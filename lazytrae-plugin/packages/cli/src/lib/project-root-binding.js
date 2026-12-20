'use strict';
let explicitRoot = null;

function bindProjectRoot(root) {
  explicitRoot = root;
}

function getProjectRoot() {
  return explicitRoot;
}

module.exports = { bindProjectRoot, getProjectRoot };
