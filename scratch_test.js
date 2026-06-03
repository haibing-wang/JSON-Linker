const { addJsonAtPath, updateJsonAtPath, deleteJsonAtPath, renameJsonKey } = require('./src/utils/jsonHelper.ts');

// Wait, jsonHelper.ts is TypeScript, we can't require it directly in Node without ts-node or transpiling.
// Let's just copy the helper definitions here and run the tests.

function addJsonAtPathTest(data, path, key, value) {
  const copy = JSON.parse(JSON.stringify(data));
  let current = copy;

  for (let i = 0; i < path.length; i++) {
    current = current[path[i]];
  }

  if (Array.isArray(current)) {
    current.push(value);
  } else if (current && typeof current === 'object') {
    current[key] = value;
  }
  return copy;
}

const data = {
  info: {
    name: "John",
    tags: ["a", "b"]
  }
};

console.log("Original:", JSON.stringify(data));

// Test 1: Add property to nested object
const res1 = addJsonAtPathTest(data, ["info"], "age", 30);
console.log("Add property:", JSON.stringify(res1));

// Test 2: Add item to nested array
const res2 = addJsonAtPathTest(data, ["info", "tags"], 2, "c");
console.log("Add item to array:", JSON.stringify(res2));

// Test 3: Add property to root
const res3 = addJsonAtPathTest(data, [], "version", "1.0");
console.log("Add to root:", JSON.stringify(res3));
