import dns from "node:dns/promises";
import net from "node:net";

export async function resolveMinecraftDestination(target, resolver = dns) {
  if (target.port !== 25565 || net.isIP(target.host)) return target;
  let records;
  try {
    records = await resolver.resolveSrv(`_minecraft._tcp.${target.host}`);
  } catch (error) {
    if (error.code === "ENOTFOUND" || error.code === "ENODATA") return target;
    throw error;
  }
  if (!records.length) return target;
  const priority = Math.min(...records.map(record => record.priority));
  const candidates = records.filter(record => record.priority === priority);
  const totalWeight = candidates.reduce((total, record) => total + record.weight, 0);
  let selected = candidates[Math.floor(Math.random() * candidates.length)];
  if (totalWeight > 0) {
    let weight = Math.random() * totalWeight;
    selected = candidates.find(record => (weight -= record.weight) < 0) ?? candidates.at(-1);
  }
  if (!selected.name || selected.name === ".") throw new Error("Minecraft service is unavailable");
  return { host: selected.name.replace(/\.$/, ""), port: selected.port };
}
