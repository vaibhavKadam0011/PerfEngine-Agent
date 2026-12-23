import { applyPatch, revertFile } from '../services/patchService.js';
import { executeGitDiff } from './gitTools.js';

export const patchCodeTool = {
  name: 'patch_code',
  description: 'Apply an optimization patch to a file',
  permission: 'write',
  async execute(args, context) {
    if (!args.file || !args.newCode) {
      throw new Error("Missing required arguments for patch_code");
    }
    
    const taskId = context.state.taskId || 'default-task';
    const patchId = `patch-${Date.now()}`;
    
    const patchData = {
      id: patchId,
      taskId,
      file: args.file,
      newCode: args.newCode
    };

    const result = await applyPatch(patchData, context);
    
    // Attempt to get the actual diff
    let diff = '';
    try {
      const diffResult = await executeGitDiff(context.projectPath);
      diff = diffResult.output;
    } catch (e) {
      diff = 'Could not generate diff';
    }
    
    return { ...result, diff };
  }
};

export const revertPatchTool = {
  name: 'revert_patch',
  description: 'Revert a previously applied patch',
  permission: 'write',
  async execute(args, context) {
    if (!args.backupPath || !args.originalFile) {
      throw new Error("Missing required arguments for revert_patch");
    }
    await revertFile(args.backupPath, args.originalFile);
    return { success: true, reverted: args.originalFile };
  }
};
