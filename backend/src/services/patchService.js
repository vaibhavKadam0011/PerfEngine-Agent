import fs from 'fs/promises';
import path from 'path';
import { parse } from '@babel/parser';

export function validateWorkspacePath(projectPath, reqPath) {
  const resolved = path.resolve(projectPath, reqPath);
  
  if (!resolved.startsWith(path.resolve(projectPath))) {
    throw new Error('Path traversal attempt blocked.');
  }

  const forbidden = ['.env', '.git', 'node_modules'];
  if (forbidden.some(f => resolved.includes(`${path.sep}${f}`) || resolved.endsWith(`${path.sep}${f}`))) {
    throw new Error(`Access to forbidden path blocked: ${reqPath}`);
  }

  const allowedExtensions = ['.js', '.jsx', '.css'];
  if (!allowedExtensions.some(ext => resolved.endsWith(ext))) {
    throw new Error(`File extension not permitted for patching: ${reqPath}`);
  }

  return resolved;
}

export async function createBackup(projectPath, taskId, patchId, filePath) {
  const fullPath = validateWorkspacePath(projectPath, filePath);
  
  const backupDir = path.resolve(projectPath, 'sandbox', 'backups', taskId, patchId);
  await fs.mkdir(backupDir, { recursive: true });
  
  const fileName = path.basename(filePath);
  const backupPath = path.join(backupDir, fileName);
  
  await fs.copyFile(fullPath, backupPath);
  return {
    originalPath: fullPath,
    backupPath,
    timestamp: new Date().toISOString(),
    patchId
  };
}

export async function revertFile(backupPath, originalFilePath) {
  await fs.copyFile(backupPath, originalFilePath);
}

export function validateSyntax(code) {
  try {
    parse(code, {
      sourceType: 'module',
      plugins: ['jsx', 'typescript']
    });
    return { valid: true };
  } catch (error) {
    return { valid: false, error: error.message };
  }
}

export async function applyPatch(patchData, context) {
  // patchData: { id, taskId, file, newCode }
  const { projectPath } = context;
  const fullPath = validateWorkspacePath(projectPath, patchData.file);
  
  const syntaxCheck = validateSyntax(patchData.newCode);
  if (!syntaxCheck.valid) {
    throw new Error(`Syntax error in proposed patch: ${syntaxCheck.error}`);
  }
  
  // Verify file exists
  try {
    await fs.access(fullPath);
  } catch (err) {
    throw new Error(`File does not exist: ${patchData.file}`);
  }
  
  const backup = await createBackup(projectPath, patchData.taskId, patchData.id, patchData.file);
  
  try {
    await fs.writeFile(fullPath, patchData.newCode, 'utf8');
    
    return { 
      success: true, 
      patchId: patchData.id, 
      filesChanged: [patchData.file],
      backupPath: backup.backupPath,
      originalPath: backup.originalPath
    };
  } catch (err) {
    await revertFile(backup.backupPath, fullPath);
    throw new Error(`Failed to write file. Restored backup. Error: ${err.message}`);
  }
}
