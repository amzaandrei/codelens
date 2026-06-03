export interface CodeStructure {
  imports: string[];
  exports: string[];
  functions: string[];
  classes: string[];
  interfaces: string[];
  constants: string[];
}

export function extractStructure(code: string): CodeStructure {
  const lines = code.split("\n");

  const imports: string[] = [];
  const exports: string[] = [];
  const functions: string[] = [];
  const classes: string[] = [];
  const interfaces: string[] = [];
  const constants: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();

    // Imports (JS/TS, Python, Go, Java)
    if (
      /^import\b/.test(trimmed) ||
      /^from\s+\S+\s+import\b/.test(trimmed) ||
      /^require\(/.test(trimmed)
    ) {
      imports.push(trimmed);
      continue;
    }

    // Exports
    const exportMatch = trimmed.match(/^export\s+(?:default\s+)?(?:const|let|var|function|class|type|interface|enum)?\s+(\w+)/);
    if (exportMatch) {
      exports.push(exportMatch[1]);
    }

    // Function declarations
    const funcMatch =
      trimmed.match(/^(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*\(/) ||
      trimmed.match(/^(?:export\s+)?(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?\(/) ||
      trimmed.match(/^(?:export\s+)?(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?function/) ||
      trimmed.match(/^def\s+(\w+)\s*\(/) ||
      trimmed.match(/^func\s+(\w+)\s*\(/);
    if (funcMatch) {
      functions.push(funcMatch[1]);
      continue;
    }

    // Classes
    const classMatch = trimmed.match(/^(?:export\s+)?(?:abstract\s+)?class\s+(\w+)/);
    if (classMatch) {
      classes.push(classMatch[1]);
      continue;
    }

    // TypeScript interfaces
    const ifaceMatch = trimmed.match(/^(?:export\s+)?interface\s+(\w+)/);
    if (ifaceMatch) {
      interfaces.push(ifaceMatch[1]);
      continue;
    }

    // Top-level constants
    const constMatch = trimmed.match(/^(?:export\s+)?(?:const|let|var)\s+([A-Z_][A-Z0-9_]*)\s*=/);
    if (constMatch) {
      constants.push(constMatch[1]);
    }
  }

  return {
    imports: [...new Set(imports)],
    exports: [...new Set(exports)],
    functions: [...new Set(functions)],
    classes: [...new Set(classes)],
    interfaces: [...new Set(interfaces)],
    constants: [...new Set(constants)],
  };
}
