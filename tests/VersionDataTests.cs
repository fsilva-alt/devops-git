using System;
using System.IO;
using GitCourse;

class VersionDataTests
{
    static void Expect(bool condition, string detail)
    {
        if (!condition) throw new Exception(detail);
    }

    static void Main()
    {
        var root = Path.Combine(Path.GetTempPath(), "gitcourse-test-" + Guid.NewGuid().ToString("N"));
        var local = Path.Combine(root, "perfil");
        var user = Path.Combine(root, "João da Silva");
        var first = new VersionData(local, user, "1.1.0");
        var next = new VersionData(local, user, "1.2.0");
        foreach (var bad in new [] { ".", "..", "a/..", "abc.", "a:b", @"..\dados" })
            Expect(!VersionData.Valid(bad), bad);
        first.Prepare();
        foreach (var name in new [] { "profile", "auth", "progress", "backups" })
        {
            var folder = Path.Combine(first.Home, name);
            Directory.CreateDirectory(folder);
            File.WriteAllText(Path.Combine(folder, "teste"), name);
        }
        var file = Path.Combine(first.Labs, "receita.md");
        File.WriteAllText(file, "bolo");
        File.SetAttributes(file, FileAttributes.ReadOnly);
        first.Prepare();
        Expect(File.ReadAllText(file) == "bolo", "a reabertura alterou o arquivo");
        next.Prepare();
        Expect(!File.Exists(Path.Combine(next.Labs, "receita.md")), "arquivo de outra versão");
        Expect(!Directory.Exists(Path.Combine(next.Home, "auth")), "conexão de outra versão");
        File.WriteAllText(Path.Combine(next.Home, "progresso"), "ok");
        File.WriteAllText(Path.Combine(next.Labs, "pizza.md"), "ok");
        var marker = Path.Combine(first.Labs, ".gitcourse-version");
        File.WriteAllText(marker, next.Version);
        bool refused = false;
        try { first.Clear(); } catch (IOException) { refused = true; }
        Expect(refused && File.Exists(file), "restauração sem identificação");
        File.WriteAllText(marker, first.Version);
        first.Clear();
        first.Prepare();
        Expect(!File.Exists(file) && Directory.GetFileSystemEntries(first.Home).Length == 1, "dados residuais");
        Expect(File.Exists(Path.Combine(next.Home, "progresso")) && File.Exists(Path.Combine(next.Labs, "pizza.md")), "outra versão foi alterada");
        Directory.Delete(root, true);
        Console.WriteLine("OK: reabertura, isolamento, recusa de pasta incorreta e restauração.");
    }
}
