import { PRESETS } from "@/lib/lab/presets";

const preset = PRESETS.find((entry) => entry.id === "bsv");
if (!preset) throw new Error("BSV preset missing");
console.log(JSON.stringify(preset.files));
