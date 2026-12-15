// Shortcuts are suggestions. Students can always stay on the current task.
'use strict';

function classroomLinks(course, progress, mod) {
  const find = (number) => course.modules.find((m) => m.exercise === number);
  const identity = find('00');
  const previous = course.modules.find((m) => mod.folder && m.folder === mod.folder && m.order < mod.order);
  return {
    identity: mod.exercise && mod !== identity && identity && progress.get(identity.id).exerciseStatus !== 'completed' ? identity.id : null,
    previous: previous && progress.get(previous.id).exerciseStatus !== 'completed' ? { id: previous.id, number: previous.exercise } : null,
  };
}

module.exports = { classroomLinks };
