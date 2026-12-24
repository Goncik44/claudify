// dev helper (Spotify must run with --remote-debugging-port=9222):
//   node dev/cdp.mjs "<js expression>"     -> prints the result
//   node dev/cdp.mjs --shot out.png        -> saves a screenshot
import { writeFileSync } from 'node:fs';
const [t] = (await (await fetch('http://127.0.0.1:9222/json')).json()).filter((x) => x.type === 'page');
const ws = new WebSocket(t.webSocketDebuggerUrl);
const shot = process.argv[2] === '--shot';
ws.onopen = () => ws.send(JSON.stringify(shot
  ? { id: 1, method: 'Page.captureScreenshot', params: { format: 'png' } }
  : { id: 1, method: 'Runtime.evaluate', params: { expression: process.argv[2], awaitPromise: true, returnByValue: true, userGesture: true } }));
ws.onmessage = (m) => {
  const { result, error } = JSON.parse(m.data);
  if (shot) writeFileSync(process.argv[3], Buffer.from(result.data, 'base64'));
  console.log(shot ? 'saved ' + process.argv[3] : JSON.stringify(error ?? result.exceptionDetails?.exception?.description ?? result.result.value, null, 1));
  ws.close();
};
