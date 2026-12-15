// Shortcuts are suggestions. Students can always stay on the current task.
'use strict';
const { isVerified } = require('./progress');

function classroomLinks(course, progress, mod) {
  const find = (number) => course.modules.find((m) => m.exercise === number);
  const identity = find('00');
  const previous = course.modules.find((m) => mod.folder && m.folder === mod.folder && m.order < mod.order);
  return {
    identity: mod.exercise && mod !== identity && identity && !isVerified(progress.get(identity.id)) ? identity.id : null,
    previous: previous && !isVerified(progress.get(previous.id)) ? { id: previous.id, number: previous.exercise } : null,
  };
}

module.exports = { classroomLinks };
