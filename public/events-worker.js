// SharedWorker: one EventSource for all ginmi tabs, so the browser keeps a single long-lived connection to the server.
// Each tab subscribes with its review id and receives only that review's events, plus "stream_open" on every (re)connect.
const tabs = new Map(); // MessagePort -> review id
const source = new EventSource("/api/events");

source.onopen = () => {
  for (const port of tabs.keys()) port.postMessage({ type: "stream_open" });
};
source.onmessage = (e) => {
  const ev = JSON.parse(e.data);
  for (const [port, review] of tabs) if (review === ev.review) port.postMessage(ev);
};

onconnect = (e) => {
  const port = e.ports[0];
  port.onmessage = ({ data }) => {
    if (data.type === "subscribe") {
      tabs.set(port, data.review);
      if (source.readyState === EventSource.OPEN) port.postMessage({ type: "stream_open" });
    }
    if (data.type === "unsubscribe") tabs.delete(port);
  };
};
