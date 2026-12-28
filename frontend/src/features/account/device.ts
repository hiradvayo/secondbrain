/** A short, readable name for a browser from its user-agent string. */
export function describeDevice(userAgent: string): string {
  const find = (table: [RegExp, string][]) => table.find(([p]) => p.test(userAgent))?.[1];

  const app = find([
    [/SecondBrainApp/, "SecondBrain Android app"],
    [/Edg\//, "Edge"],
    [/Firefox\//, "Firefox"],
    [/Chrome\//, "Chrome"],
    [/Safari\//, "Safari"],
  ]);
  const system = find([
    [/Android/, "Android"],
    [/iPhone|iPad/, "iOS"],
    [/Mac OS X/, "macOS"],
    [/Windows/, "Windows"],
    [/Linux/, "Linux"],
  ]);

  return [app, system].filter(Boolean).join(" · ") || userAgent.slice(0, 40) || "?";
}
