// Checks if a given value is a string and conforms to a basic URL format.
export function isUrl(val: any): boolean {
  if (typeof val !== 'string') return false;
  // Simple check for http or https protocol
  return val.startsWith('http://') || val.startsWith('https://');
}

// Recursively counts occurrences of URLs inside any JSON value (Object, Array, Primitive).
export function countUrlsInJson(data: any): number {
  let count = 0;

  function traverse(item: any) {
    if (isUrl(item)) {
      count++;
    } else if (Array.isArray(item)) {
      for (const element of item) {
        traverse(element);
      }
    } else if (item !== null && typeof item === 'object') {
      for (const key in item) {
        if (Object.prototype.hasOwnProperty.call(item, key)) {
          traverse(item[key]);
        }
      }
    }
  }

  traverse(data);
  return count;
}

// Immutably updates a JSON value at a given path.
export function updateJsonAtPath(data: any, path: (string | number)[], value: any): any {
  if (path.length === 0) return value;

  const copy = JSON.parse(JSON.stringify(data));
  let current = copy;

  for (let i = 0; i < path.length - 1; i++) {
    current = current[path[i]];
  }

  const lastKey = path[path.length - 1];
  current[lastKey] = value;
  return copy;
}

// Immutably renames a JSON object key at a given path.
export function renameJsonKey(data: any, path: (string | number)[], newKey: string): any {
  if (path.length === 0) return data;

  const copy = JSON.parse(JSON.stringify(data));
  let current = copy;

  for (let i = 0; i < path.length - 1; i++) {
    current = current[path[i]];
  }

  const oldKey = path[path.length - 1];
  if (oldKey !== newKey && current && typeof current === 'object' && !Array.isArray(current)) {
    current[newKey] = current[oldKey];
    delete current[oldKey];
  }
  return copy;
}

// Immutably deletes a JSON value at a given path.
export function deleteJsonAtPath(data: any, path: (string | number)[]): any {
  if (path.length === 0) return null;

  const copy = JSON.parse(JSON.stringify(data));
  let current = copy;

  for (let i = 0; i < path.length - 1; i++) {
    current = current[path[i]];
  }

  const lastKey = path[path.length - 1];
  if (Array.isArray(current)) {
    current.splice(Number(lastKey), 1);
  } else if (current && typeof current === 'object') {
    delete current[lastKey];
  }
  return copy;
}

// Immutably appends or inserts a value into a JSON object/array at a given path.
export function addJsonAtPath(data: any, path: (string | number)[], key: string | number, value: any): any {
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
