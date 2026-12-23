import { exec } from 'child_process';
import util from 'util';

const execAsync = util.promisify(exec);

async function runPredefinedCommand(command, cwd) {
  try {
    const { stdout, stderr } = await execAsync(command, { 
      cwd, 
      timeout: 30000, 
      maxBuffer: 1024 * 1024 // 1MB 
    });
    
    return { 
      success: true, 
      command, 
      exitCode: 0, 
      output: stdout.substring(0, 5000) 
    };
  } catch (err) {
    return { 
      success: false, 
      command, 
      exitCode: err.code || 1, 
      error: err.message,
      output: err.stdout ? err.stdout.substring(0, 5000) : ''
    };
  }
}

export async function executeGitDiff(cwd) {
  return runPredefinedCommand('git diff', cwd);
}

export const gitStatusTool = {
  name: 'git_status',
  description: 'Check git status',
  permission: 'read',
  async execute(args, context) {
    return runPredefinedCommand('git status --short', context.projectPath);
  }
};

export const gitDiffTool = {
  name: 'git_diff',
  description: 'Show git diff',
  permission: 'read',
  async execute(args, context) {
    return executeGitDiff(context.projectPath);
  }
};

export const gitRestoreTool = {
  name: 'git_restore',
  description: 'Restore files in git working tree',
  permission: 'write',
  async execute(args, context) {
    return runPredefinedCommand('git restore .', context.projectPath);
  }
};
