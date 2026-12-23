import 'dotenv/config';
import http from 'http';
import { createExpressApp } from './server/express.js';
import { setupWebSocket } from './server/websocket.js';

// Register tools explicitly to ensure they are available to Agent globally
import { registerTool, registry } from './tools/toolRegistry.js';
import { readFileTool, listFilesTool } from './tools/fileTools.js';
import { analyzeAstTool } from './tools/astTools.js';
import { profileAppTool } from './tools/profilerTools.js';
import { patchCodeTool, revertPatchTool } from './tools/patchTools.js';
import { runTestsTool } from './tools/testTools.js';
import { evaluateTool } from './tools/evaluateTools.js';
import { reflectTool } from './tools/reflectionTools.js';
import { replanTool } from './tools/replanTools.js';
import { benchmarkTool } from './tools/benchmarkTools.js';

import { optimizeTool } from './tools/optimizeTools.js';

registry.clear();
registerTool(readFileTool);
registerTool(listFilesTool);
registerTool(analyzeAstTool);
registerTool(profileAppTool);
registerTool(patchCodeTool);
registerTool(revertPatchTool);
registerTool(runTestsTool);
registerTool(evaluateTool);
registerTool(reflectTool);
registerTool(replanTool);
registerTool(benchmarkTool);
registerTool(optimizeTool);


const PORT = process.env.PORT || 3000;

const app = createExpressApp();
const server = http.createServer(app);

setupWebSocket(server);

server.listen(PORT, () => {
  console.log(`PerfEngine-Agent Backend running on http://localhost:${PORT}`);
});
