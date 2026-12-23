import fs from 'fs/promises';
import path from 'path';

function resolveSafePath(workspace, reqPath) {
  const resolved = path.resolve(workspace, reqPath);
  if (!resolved.startsWith(path.resolve(workspace))) {
    throw new Error('Path traversal attempt blocked.');
  }
  return resolved;
}

export const readFileTool = {
  name: 'read_file',
  description: 'Read a project source file',
  permission: 'read',
  async execute(args, context) {
    const safePath = resolveSafePath(context.projectPath, args.path);
    const content = await fs.readFile(safePath, 'utf8');
    return { content };
  }
};

export const listFilesTool = {
  name: 'list_files',
  description: 'List files in project directory',
  permission: 'read',
  async execute(args, context) {
    const safePath = resolveSafePath(context.projectPath, args.path || '.');
    const files = await fs.readdir(safePath);
    return { files };
  }
};
