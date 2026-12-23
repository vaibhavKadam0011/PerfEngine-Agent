import { exec } from 'child_process';
import util from 'util';
import path from 'path';

const execAsync = util.promisify(exec);

async function runPredefinedCommand(command, cwd) {
  const startTime = Date.now();
  try {
    const { stdout } = await execAsync(command, { 
      cwd, 
      timeout: 30000, 
      maxBuffer: 1024 * 1024 
    });
    
    return { 
      success: true, 
      command, 
      exitCode: 0, 
      duration: Date.now() - startTime,
      output: stdout.substring(0, 5000),
      errors: []
    };
  } catch (err) {
    return { 
      success: false, 
      command, 
      exitCode: err.code || 1, 
      duration: Date.now() - startTime,
      output: err.stdout ? err.stdout.substring(0, 5000) : '',
      errors: [err.message]
    };
  }
}

function getTargetAppPath(projectPath) {
  return projectPath.endsWith('target-app') 
    ? projectPath 
    : path.join(projectPath, 'target-app');
}

export const runTestsTool = {
  name: 'run_tests',
  description: 'Run predefined tests in the target application',
  permission: 'read',
  async execute(args, context) {
    const targetAppPath = getTargetAppPath(context.projectPath);
    return runPredefinedCommand('npm run build', targetAppPath); // Treating build as our test since we have no vitest in target-app yet
  }
};

export const runBuildTool = {
  name: 'run_build',
  description: 'Build the target application',
  permission: 'read',
  async execute(args, context) {
    const targetAppPath = getTargetAppPath(context.projectPath);
    return runPredefinedCommand('npm run build', targetAppPath);
  }
};

export const runLintTool = {
  name: 'run_lint',
  description: 'Lint the target application',
  permission: 'read',
  async execute(args, context) {
    const targetAppPath = getTargetAppPath(context.projectPath);
    return runPredefinedCommand('npm run lint', targetAppPath);
  }
};
