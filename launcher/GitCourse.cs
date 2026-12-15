// GitCourse.exe — single-file launcher for the Git course.
//
// The payload (VSCodium + Portable Git + GitHub CLI + course) is embedded as a resource.
// On first launch (or after an update) it is extracted to a private, versioned cache:
//
//   %LOCALAPPDATA%\GitCourse\packages\<version>\    replaceable binaries
//   %LOCALAPPDATA%\GitCourse\v<version>\           settings, credentials, progress, backups
//   %USERPROFILE%\GitCourse\v<version>\labs\       repositories and local remotes
//
// Then VSCodium starts with an explicit --user-data-dir/--extensions-dir and the course
// environment. No installer, no administrator rights, no registry entries.
//
// Built with the C# compiler that ships with Windows (.NET Framework 4.x, C# 5):
// see build/build.ps1. Options:
//   --reset-runtime   extract the runtime again (keeps labs and progress)
//   --version         show the version and exit

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyTitle("GitCourse")]
[assembly: AssemblyProduct("GitCourse — Curso de Git")]
[assembly: AssemblyDescription("Curso de Git: VSCodium, Git Bash e GitHub CLI num único executável")]

namespace GitCourse
{
    sealed class Manifest
    {
        public string Version = "0.0.0";
        public string Sha256 = "";
        public long Files;
        public long Bytes;

        public static Manifest Load()
        {
            var m = new Manifest();
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("GitCourse.payload.json"))
            {
                if (s == null) throw new InvalidOperationException("Este executável não contém o pacote do curso (payload.json).");
                string json = new StreamReader(s, Encoding.UTF8).ReadToEnd();
                m.Version = Str(json, "version", m.Version);
                m.Sha256 = Str(json, "sha256", "");
                m.Files = Num(json, "files");
                m.Bytes = Num(json, "bytes");
            }
            if (!VersionData.Valid(m.Version)) throw new InvalidOperationException("Versão inválida no pacote: " + m.Version);
            return m;
        }

        static string Str(string json, string key, string def)
        {
            var match = Regex.Match(json, "\"" + key + "\"\\s*:\\s*\"([^\"]*)\"");
            return match.Success ? match.Groups[1].Value : def;
        }

        static long Num(string json, string key)
        {
            var match = Regex.Match(json, "\"" + key + "\"\\s*:\\s*([0-9]+)");
            return match.Success ? long.Parse(match.Groups[1].Value) : 0;
        }
    }

    // The two roots are base directories, never deletion targets. The running editor
    // only signals a reset. It cannot supply paths to the cleanup routine.
    sealed class VersionData
    {
        public readonly string HomeRoot, LabsRoot, Home, Labs, Version;

        public static bool Valid(string version)
        {
            return Regex.IsMatch(version, @"\A[0-9A-Za-z](?:[0-9A-Za-z.+\-]{0,62}[0-9A-Za-z])?\z");
        }

        public VersionData(string homeRoot, string labsRoot, string version)
        {
            if (!Valid(version)) throw new ArgumentException("Versão inválida.");
            HomeRoot = Path.GetFullPath(homeRoot);
            LabsRoot = Path.GetFullPath(labsRoot);
            Version = version;
            Home = Path.Combine(HomeRoot, "v" + version);
            Labs = Path.Combine(LabsRoot, "v" + version, "labs");
            if (Labs.StartsWith(Home + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase) ||
                Home.StartsWith(Labs + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
                throw new IOException("O perfil e a pasta dos desafios precisam ficar em pastas separadas.");
        }

        static void CheckDirectory(string path)
        {
            var dir = new DirectoryInfo(path);
            if (dir.Exists && (dir.Attributes & FileAttributes.ReparsePoint) != 0)
                throw new IOException("A pasta é um link. A restauração foi cancelada: " + path);
        }

        public void Prepare()
        {
            foreach (var dir in new [] { Home, Path.GetDirectoryName(Labs), Labs })
                CheckDirectory(dir);
            foreach (var dir in new [] { Home, Labs })
            {
                Directory.CreateDirectory(dir);
                var marker = Path.Combine(dir, ".gitcourse-version");
                if (!File.Exists(marker))
                {
                    if (Directory.GetFileSystemEntries(dir).Length != 0)
                        throw new IOException("A pasta já contém arquivos de outra origem: " + dir);
                    File.WriteAllText(marker, Version);
                }
                if (File.ReadAllText(marker) != Version)
                    throw new IOException("A pasta pertence a outra versão do curso: " + dir);
            }
        }

        static void RemoveTree(DirectoryInfo dir)
        {
            foreach (FileSystemInfo entry in dir.GetFileSystemInfos())
            {
                // Remove links themselves, never their targets.
                if ((entry.Attributes & FileAttributes.ReparsePoint) != 0) entry.Delete();
                else if (entry is DirectoryInfo) RemoveTree((DirectoryInfo)entry);
                else { entry.Attributes = FileAttributes.Normal; entry.Delete(); }
            }
            dir.Delete();
        }

        public void Clear()
        {
            CheckDirectory(HomeRoot);
            CheckDirectory(LabsRoot);
            CheckDirectory(Path.GetDirectoryName(Labs));
            foreach (var dir in new [] { Home, Labs })
            {
                CheckDirectory(dir);
                if (File.ReadAllText(Path.Combine(dir, ".gitcourse-version")) != Version)
                    throw new IOException("A versão da pasta não confere: " + dir);
            }
            // Move both folders out of service before deleting anything. A locked
            // directory (another process) leaves the existing profile usable.
            var suffix = ".reset-" + Guid.NewGuid().ToString("N");
            Directory.Move(Home, Home + suffix);
            try { Directory.Move(Labs, Labs + suffix); }
            catch { Directory.Move(Home + suffix, Home); throw; }
            foreach (var dir in new [] { Home + suffix, Labs + suffix })
                RemoveTree(new DirectoryInfo(dir));
        }
    }

    static class Program
    {
        static string logFile;

        [STAThread]
        static int Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Manifest manifest;
            try
            {
                manifest = Manifest.Load();
            }
            catch (Exception ex)
            {
                MessageBox.Show(ex.Message, "GitCourse", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return 1;
            }
            if (Array.IndexOf(args, "--version") >= 0)
            {
                MessageBox.Show("GitCourse " + manifest.Version, "GitCourse", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return 0;
            }

            string app = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "GitCourse");
            string user = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "GitCourse");
            var data = new VersionData(EnvOr("GITCOURSE_HOME_ROOT", EnvOr("GITCOURSE_HOME", app)),
                EnvOr("GITCOURSE_LABS_ROOT", EnvOr("GITCOURSE_LABS", user)), manifest.Version);
            string home = data.Home;
            string labs = data.Labs;
            string runtimeRoot = Path.Combine(data.HomeRoot, "packages");
            string runtime = Path.Combine(runtimeRoot, manifest.Version);
            try
            {
                data.Prepare();
                Directory.CreateDirectory(Path.Combine(home, "logs"));
                logFile = Path.Combine(home, "logs", "launcher.log");
                Log("GitCourse " + manifest.Version + " starting; home=" + home);

                if (!Environment.Is64BitOperatingSystem)
                    throw new InvalidOperationException("O GitCourse precisa do Windows 10 ou 11 de 64 bits.");

                bool reset = Array.IndexOf(args, "--reset-runtime") >= 0;
                using (var mutex = new Mutex(false, @"Local\GitCourse-runtime"))
                {
                    try { mutex.WaitOne(); } catch (AbandonedMutexException) { }
                    try
                    {
                        if (reset) DeleteDirectory(runtime);
                        if (!IsComplete(runtime, manifest))
                        {
                            CheckDiskSpace(home, manifest);
                            ExtractWithProgress(manifest, runtimeRoot, runtime);
                        }
                    }
                    finally
                    {
                        mutex.ReleaseMutex();
                    }
                }

                while (true)
                {
                    string profile = Path.Combine(home, "profile");
                    string userData = Path.Combine(profile, "user-data");
                    string extensions = Path.Combine(profile, "extensions");
                    foreach (var d in new[] { Path.Combine(userData, "User"), extensions, Path.Combine(profile, "gh"), Path.Combine(home, "auth"), Path.Combine(home, "progress"), Path.Combine(home, "logs") })
                        Directory.CreateDirectory(d);
                    string settings = Path.Combine(userData, "User", "settings.json");
                    string defaults = Path.Combine(runtime, "profile-defaults", "settings.json");
                    if (!File.Exists(settings) && File.Exists(defaults)) File.Copy(defaults, settings);
                    string gitconfig = Path.Combine(profile, "gitconfig");
                    if (!File.Exists(gitconfig)) File.WriteAllText(gitconfig, "");

                    // A unique request belongs to this launch only. A previous crash
                    // cannot make the next launch reset a student's work.
                    string request = ".reset-" + Guid.NewGuid().ToString("N");
                    using (var editor = Launch(manifest, data, runtime, profile, userData, extensions, gitconfig, request))
                        editor.WaitForExit();
                    var marker = Path.Combine(home, request);
                    if (!File.Exists(marker) || File.ReadAllText(marker) != manifest.Version) break;
                    // Terminal processes can take a moment to release their handles.
                    for (int attempt = 0; ; attempt++)
                    {
                        try { data.Clear(); break; }
                        catch (IOException)
                        {
                            if (attempt >= 8 || !Directory.Exists(home) || !Directory.Exists(labs)) throw;
                            Thread.Sleep(500);
                        }
                    }
                    data.Prepare();
                }
                return 0;
            }
            catch (Exception ex)
            {
                Log("ERROR " + ex);
                MessageBox.Show(
                    "Não consegui abrir o curso.\n\n" + ex.Message +
                    "\n\nSe o problema continuar, rode o GitCourse com --reset-runtime ou mostre este erro ao professor. " +
                    "Pasta dos desafios desta versão: " + labs,
                    "GitCourse", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return 1;
            }
        }

        static string EnvOr(string name, string def)
        {
            string v = Environment.GetEnvironmentVariable(name);
            return string.IsNullOrEmpty(v) ? def : v;
        }

        static void Log(string message)
        {
            if (logFile == null) return;
            try { File.AppendAllText(logFile, DateTime.Now.ToString("s") + " " + message + Environment.NewLine); } catch { }
        }

        // ------------------------------------------------------------------ runtime cache

        static bool IsComplete(string runtime, Manifest m)
        {
            string marker = Path.Combine(runtime, ".complete");
            if (!File.Exists(marker)) return false;
            string content = File.ReadAllText(marker);
            if (content.IndexOf(m.Sha256, StringComparison.OrdinalIgnoreCase) < 0) return false;
            return File.Exists(Path.Combine(runtime, @"editor\VSCodium.exe"))
                && File.Exists(Path.Combine(runtime, @"tools\git\usr\bin\bash.exe"))
                && File.Exists(Path.Combine(runtime, @"course\course.yml"));
        }

        static void CheckDiskSpace(string home, Manifest m)
        {
            try
            {
                var drive = new DriveInfo(Path.GetPathRoot(Path.GetFullPath(home)));
                long need = m.Bytes + 200L * 1024 * 1024;
                if (drive.AvailableFreeSpace < need)
                    throw new InvalidOperationException(string.Format("Espaço em disco insuficiente em {0}: são necessários {1:N0} MB livres.", drive.Name, need / (1024 * 1024)));
            }
            catch (ArgumentException) { }
        }

        static void ExtractWithProgress(Manifest m, string runtimeRoot, string runtime)
        {
            Directory.CreateDirectory(runtimeRoot);
            string tmp = runtime + ".tmp-" + Guid.NewGuid().ToString("N").Substring(0, 8);
            Exception failure = null;
            var form = new ProgressForm(m.Version);
            var worker = new Thread(delegate ()
            {
                try
                {
                    form.Status("Conferindo o pacote do curso…");
                    VerifyPayload(m);
                    Extract(m, tmp, form);
                    form.Status("Finalizando…");
                    if (Directory.Exists(runtime)) DeleteDirectory(runtime);
                    Directory.Move(tmp, runtime);
                    File.WriteAllText(Path.Combine(runtime, ".complete"), m.Version + " " + m.Sha256 + Environment.NewLine);
                }
                catch (Exception ex)
                {
                    failure = ex;
                    try { DeleteDirectory(tmp); } catch { }
                }
                finally
                {
                    form.Finish();
                }
            });
            worker.IsBackground = true;
            worker.Start();
            Application.Run(form);
            worker.Join();
            if (failure != null) throw new InvalidOperationException("A preparação do curso falhou: " + failure.Message, failure);
            Log("extracted " + m.Files + " files to " + runtime);
        }

        static Stream OpenPayload()
        {
            var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("GitCourse.payload.zip");
            if (s == null) throw new InvalidOperationException("Este executável não contém o pacote do curso.");
            return s;
        }

        static void VerifyPayload(Manifest m)
        {
            if (string.IsNullOrEmpty(m.Sha256)) return;
            using (var s = OpenPayload())
            using (var sha = SHA256.Create())
            {
                string hex = BitConverter.ToString(sha.ComputeHash(s)).Replace("-", "").ToLowerInvariant();
                if (!string.Equals(hex, m.Sha256, StringComparison.OrdinalIgnoreCase))
                    throw new InvalidOperationException("O executável está corrompido (hash do pacote não confere). Baixe o GitCourse de novo.");
            }
        }

        /// Extracts with several workers (each with its own stream), rejecting paths that escape the target.
        static void Extract(Manifest m, string target, ProgressForm form)
        {
            Directory.CreateDirectory(target);
            string root = Path.GetFullPath(target).TrimEnd('\\') + "\\";
            int workers = Math.Max(2, Math.Min(6, Environment.ProcessorCount));
            long total = Math.Max(1, m.Bytes);
            long done = 0;
            long files = 0;
            Exception failure = null;
            var threads = new List<Thread>();
            for (int w = 0; w < workers; w++)
            {
                int slot = w;
                var t = new Thread(delegate ()
                {
                    try
                    {
                        using (var s = OpenPayload())
                        using (var zip = new ZipArchive(s, ZipArchiveMode.Read))
                        {
                            int i = 0;
                            foreach (var entry in zip.Entries)
                            {
                                if (failure != null) return;
                                if (i++ % workers != slot) continue;
                                string name = entry.FullName.Replace('/', '\\');
                                string full = Path.GetFullPath(Path.Combine(target, name));
                                if (!full.StartsWith(root, StringComparison.OrdinalIgnoreCase))
                                    throw new InvalidOperationException("Caminho inválido no pacote: " + entry.FullName);
                                if (name.EndsWith("\\")) { Directory.CreateDirectory(full); continue; }
                                Directory.CreateDirectory(Path.GetDirectoryName(full));
                                using (var input = entry.Open())
                                using (var output = new FileStream(full, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920))
                                {
                                    input.CopyTo(output, 81920);
                                }
                                File.SetLastWriteTimeUtc(full, entry.LastWriteTime.UtcDateTime);
                                long d = Interlocked.Add(ref done, entry.Length);
                                long f = Interlocked.Increment(ref files);
                                if (f % 64 == 0) form.Progress(d, total, f, m.Files);
                            }
                        }
                    }
                    catch (Exception ex)
                    {
                        failure = ex;
                    }
                });
                t.IsBackground = true;
                threads.Add(t);
                t.Start();
            }
            foreach (var t in threads) t.Join();
            if (failure != null) throw failure;
            form.Progress(total, total, files, m.Files);
            if (m.Files > 0 && files != m.Files)
                throw new InvalidOperationException(string.Format("Foram extraídos {0} arquivos, mas o pacote tem {1}.", files, m.Files));
            if (m.Bytes > 0 && done != m.Bytes)
                throw new InvalidOperationException("O tamanho dos arquivos extraídos não confere com o pacote.");
        }

        static void DeleteDirectory(string dir)
        {
            if (!Directory.Exists(dir)) return;
            foreach (var f in Directory.GetFiles(dir, "*", SearchOption.AllDirectories))
                File.SetAttributes(f, FileAttributes.Normal);
            Directory.Delete(dir, true);
        }

        // ------------------------------------------------------------------ launch

        static Process Launch(Manifest m, VersionData data, string runtime, string profile, string userData, string extensions, string gitconfig, string request)
        {
            string home = data.Home;
            string labs = data.Labs;
            string editor = Path.Combine(runtime, @"editor\VSCodium.exe");
            string git = Path.Combine(runtime, @"tools\git");
            var psi = new ProcessStartInfo(editor);
            psi.UseShellExecute = false;
            psi.WorkingDirectory = labs;
            psi.Arguments = string.Join(" ", new[] {
                Quote("--user-data-dir"), Quote(userData),
                Quote("--extensions-dir"), Quote(extensions),
                Quote("--disable-workspace-trust"),
                Quote(labs),
            });
            var env = psi.EnvironmentVariables;
            env.Remove("ELECTRON_RUN_AS_NODE");
            env.Remove("VSCODE_DEV");
            env.Remove("GIT_DIR");
            env.Remove("GIT_WORK_TREE");
            env.Remove("GH_TOKEN");
            env.Remove("GITHUB_TOKEN");
            env.Remove("GH_HOST");
            env["GITCOURSE_VERSION"] = m.Version;
            env["GITCOURSE_HOME_ROOT"] = data.HomeRoot;
            env["GITCOURSE_LABS_ROOT"] = data.LabsRoot;
            env["GITCOURSE_RESET_REQUEST"] = request;
            env["HISTFILE"] = Path.Combine(profile, "bash_history").Replace('\\', '/');
            env["GITCOURSE_HOME"] = home;
            env["GITCOURSE_RUNTIME"] = runtime;
            env["GITCOURSE_COURSE"] = Path.Combine(runtime, "course");
            env["GITCOURSE_LABS"] = labs;
            env["GITCOURSE_GIT_DIR"] = git;
            env["GITCOURSE_GH_EXE"] = Path.Combine(runtime, @"tools\gh\bin\gh.exe");
            env["GITCOURSE_EDITOR_EXE"] = editor;
            env["GITCOURSE_EDITOR_CLI"] = Path.Combine(runtime, @"editor\bin\codium");
            env["GITCOURSE_BROKER_FILE"] = Path.Combine(home, @"auth\broker");
            env["LABS_DIR"] = labs;
            env["GIT_CONFIG_GLOBAL"] = gitconfig;
            env["GIT_CONFIG_NOSYSTEM"] = "1";
            env["GIT_CONFIG_COUNT"] = "5";
            env["GIT_CONFIG_KEY_0"] = "credential.https://github.com.helper";
            env["GIT_CONFIG_VALUE_0"] = "gitcourse";
            env["GIT_CONFIG_KEY_1"] = "core.autocrlf";
            env["GIT_CONFIG_VALUE_1"] = "false";
            env["GIT_CONFIG_KEY_2"] = "core.fscache";
            env["GIT_CONFIG_VALUE_2"] = "true";
            env["GIT_CONFIG_KEY_3"] = "core.symlinks";
            env["GIT_CONFIG_VALUE_3"] = "false";
            env["GIT_CONFIG_KEY_4"] = "help.format";
            env["GIT_CONFIG_VALUE_4"] = "html";
            env["GH_CONFIG_DIR"] = Path.Combine(profile, "gh");
            env["GH_NO_UPDATE_NOTIFIER"] = "1";
            env["VSCODE_PORTABLE"] = profile;   // argv.json and temp files stay in the course profile
            string path = env["PATH"] ?? "";
            env["PATH"] = string.Join(";", new[] {
                Path.Combine(runtime, @"tools\bin"),
                Path.Combine(runtime, @"course\scripts"),
                Path.Combine(git, "cmd"),
                path,
            });
            Log("launch " + editor + " " + psi.Arguments);
            return Process.Start(psi);
        }

        static string Quote(string arg)
        {
            if (arg.Length > 0 && arg.IndexOfAny(new[] { ' ', '\t', '"' }) < 0) return arg;
            var sb = new StringBuilder("\"");
            int backslashes = 0;
            foreach (char c in arg)
            {
                if (c == '\\') { backslashes++; continue; }
                if (c == '"') { sb.Append('\\', backslashes * 2 + 1); sb.Append('"'); backslashes = 0; continue; }
                sb.Append('\\', backslashes); backslashes = 0; sb.Append(c);
            }
            sb.Append('\\', backslashes * 2);
            sb.Append('"');
            return sb.ToString();
        }
    }

    /// Small window shown only while the runtime is being extracted (first launch / update).
    sealed class ProgressForm : Form
    {
        readonly Label label;
        readonly Label detail;
        readonly ProgressBar bar;
        volatile bool finished;

        public ProgressForm(string version)
        {
            Text = "Curso de Git";
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            MinimizeBox = true;
            StartPosition = FormStartPosition.CenterScreen;
            AutoScaleMode = AutoScaleMode.Dpi;
            ClientSize = new Size(460, 150);
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
            label = new Label { Left = 20, Top = 18, Width = 420, Height = 24, Font = new Font("Segoe UI", 11f), Text = "Preparando o curso (só na primeira vez)…" };
            detail = new Label { Left = 20, Top = 48, Width = 420, Height = 20, Font = new Font("Segoe UI", 9f), ForeColor = SystemColors.GrayText, Text = "Versão " + version };
            bar = new ProgressBar { Left = 20, Top = 80, Width = 420, Height = 20, Minimum = 0, Maximum = 1000, Style = ProgressBarStyle.Marquee };
            var note = new Label { Left = 20, Top = 112, Width = 420, Height = 20, Font = new Font("Segoe UI", 8.5f), ForeColor = SystemColors.GrayText, Text = "Seus arquivos e seu progresso ficam salvos nesta versão." };
            Controls.Add(label);
            Controls.Add(detail);
            Controls.Add(bar);
            Controls.Add(note);
        }

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            if (!finished && e.CloseReason == CloseReason.UserClosing) e.Cancel = true;   // extraction must finish
            base.OnFormClosing(e);
        }

        void Ui(Action a)
        {
            if (!IsHandleCreated) { try { a(); } catch { } return; }
            try { BeginInvoke(a); } catch (InvalidOperationException) { }
        }

        public void Status(string text)
        {
            Ui(delegate { label.Text = text; });
        }

        public void Progress(long done, long total, long files, long totalFiles)
        {
            int value = (int)Math.Min(1000, done * 1000 / Math.Max(1, total));
            Ui(delegate
            {
                if (bar.Style != ProgressBarStyle.Continuous) { bar.Style = ProgressBarStyle.Continuous; label.Text = "Preparando o curso (só na primeira vez)…"; }
                bar.Value = value;
                detail.Text = string.Format("{0:N0} de {1:N0} arquivos · {2} MB de {3} MB", files, totalFiles, done / (1024 * 1024), total / (1024 * 1024));
            });
        }

        public void Finish()
        {
            finished = true;
            Ui(delegate { Close(); });
        }
    }
}
