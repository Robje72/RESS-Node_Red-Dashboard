// Vervanging voor servermodules die in de browser niets te doen hebben (express, socket.io, axios, https, net, fs).
const EventEmitter = require("events");
class Server extends EventEmitter { constructor() { super(); Server.laatste = this; } use() {} disconnectSockets() {} }
const express = () => ({ use() {}, get() {} });
module.exports = Object.assign(express, { static: () => () => {}, Server, Agent: class {}, isIPv6: () => false, existsSync: () => false, readFileSync: () => "" });
