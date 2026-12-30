// chromegogogo Worker 入口（构建产物，勿手改；源码见 src/worker.js、src/sources.js）
// 内嵌 js-yaml（MIT）解析 Clash/ShadowQUIC 的 YAML 配置。
const js_yaml_default = (() => {
function isNothing(subject) {
  return typeof subject === "undefined" || subject === null;
}
function isObject(subject) {
  return typeof subject === "object" && subject !== null;
}
function toArray(sequence) {
  if (Array.isArray(sequence))
    return sequence;
  else if (isNothing(sequence))
    return [];
  return [sequence];
}
function extend(target, source) {
  var index, length, key, sourceKeys;
  if (source) {
    sourceKeys = Object.keys(source);
    for (index = 0, length = sourceKeys.length; index < length; index += 1) {
      key = sourceKeys[index];
      target[key] = source[key];
    }
  }
  return target;
}
function repeat(string, count) {
  var result = "", cycle;
  for (cycle = 0; cycle < count; cycle += 1) {
    result += string;
  }
  return result;
}
function isNegativeZero(number) {
  return number === 0 && Number.NEGATIVE_INFINITY === 1 / number;
}
var isNothing_1 = isNothing;
var isObject_1 = isObject;
var toArray_1 = toArray;
var repeat_1 = repeat;
var isNegativeZero_1 = isNegativeZero;
var extend_1 = extend;
var common = {
  isNothing: isNothing_1,
  isObject: isObject_1,
  toArray: toArray_1,
  repeat: repeat_1,
  isNegativeZero: isNegativeZero_1,
  extend: extend_1
};
function formatError(exception2, compact) {
  var where = "", message = exception2.reason || "(unknown reason)";
  if (!exception2.mark)
    return message;
  if (exception2.mark.name) {
    where += 'in "' + exception2.mark.name + '" ';
  }
  where += "(" + (exception2.mark.line + 1) + ":" + (exception2.mark.column + 1) + ")";
  if (!compact && exception2.mark.snippet) {
    where += "\n\n" + exception2.mark.snippet;
  }
  return message + " " + where;
}
function YAMLException$1(reason, mark) {
  Error.call(this);
  this.name = "YAMLException";
  this.reason = reason;
  this.mark = mark;
  this.message = formatError(this, false);
  if (Error.captureStackTrace) {
    Error.captureStackTrace(this, this.constructor);
  } else {
    this.stack = new Error().stack || "";
  }
}
YAMLException$1.prototype = Object.create(Error.prototype);
YAMLException$1.prototype.constructor = YAMLException$1;
YAMLException$1.prototype.toString = function toString(compact) {
  return this.name + ": " + formatError(this, compact);
};
var exception = YAMLException$1;
function getLine(buffer, lineStart, lineEnd, position, maxLineLength) {
  var head = "";
  var tail = "";
  var maxHalfLength = Math.floor(maxLineLength / 2) - 1;
  if (position - lineStart > maxHalfLength) {
    head = " ... ";
    lineStart = position - maxHalfLength + head.length;
  }
  if (lineEnd - position > maxHalfLength) {
    tail = " ...";
    lineEnd = position + maxHalfLength - tail.length;
  }
  return {
    str: head + buffer.slice(lineStart, lineEnd).replace(/\t/g, "\u2192") + tail,
    pos: position - lineStart + head.length
  };
}
function padStart(string, max) {
  return common.repeat(" ", max - string.length) + string;
}
function makeSnippet(mark, options) {
  options = Object.create(options || null);
  if (!mark.buffer)
    return null;
  if (!options.maxLength)
    options.maxLength = 79;
  if (typeof options.indent !== "number")
    options.indent = 1;
  if (typeof options.linesBefore !== "number")
    options.linesBefore = 3;
  if (typeof options.linesAfter !== "number")
    options.linesAfter = 2;
  var re = /\r?\n|\r|\0/g;
  var lineStarts = [0];
  var lineEnds = [];
  var match;
  var foundLineNo = -1;
  while (match = re.exec(mark.buffer)) {
    lineEnds.push(match.index);
    lineStarts.push(match.index + match[0].length);
    if (mark.position <= match.index && foundLineNo < 0) {
      foundLineNo = lineStarts.length - 2;
    }
  }
  if (foundLineNo < 0)
    foundLineNo = lineStarts.length - 1;
  var result = "", i, line;
  var lineNoLength = Math.min(mark.line + options.linesAfter, lineEnds.length).toString().length;
  var maxLineLength = options.maxLength - (options.indent + lineNoLength + 3);
  for (i = 1; i <= options.linesBefore; i++) {
    if (foundLineNo - i < 0)
      break;
    line = getLine(
      mark.buffer,
      lineStarts[foundLineNo - i],
      lineEnds[foundLineNo - i],
      mark.position - (lineStarts[foundLineNo] - lineStarts[foundLineNo - i]),
      maxLineLength
    );
    result = common.repeat(" ", options.indent) + padStart((mark.line - i + 1).toString(), lineNoLength) + " | " + line.str + "\n" + result;
  }
  line = getLine(mark.buffer, lineStarts[foundLineNo], lineEnds[foundLineNo], mark.position, maxLineLength);
  result += common.repeat(" ", options.indent) + padStart((mark.line + 1).toString(), lineNoLength) + " | " + line.str + "\n";
  result += common.repeat("-", options.indent + lineNoLength + 3 + line.pos) + "^\n";
  for (i = 1; i <= options.linesAfter; i++) {
    if (foundLineNo + i >= lineEnds.length)
      break;
    line = getLine(
      mark.buffer,
      lineStarts[foundLineNo + i],
      lineEnds[foundLineNo + i],
      mark.position - (lineStarts[foundLineNo] - lineStarts[foundLineNo + i]),
      maxLineLength
    );
    result += common.repeat(" ", options.indent) + padStart((mark.line + i + 1).toString(), lineNoLength) + " | " + line.str + "\n";
  }
  return result.replace(/\n$/, "");
}
var snippet = makeSnippet;
var TYPE_CONSTRUCTOR_OPTIONS = [
  "kind",
  "multi",
  "resolve",
  "construct",
  "instanceOf",
  "predicate",
  "represent",
  "representName",
  "defaultStyle",
  "styleAliases"
];
var YAML_NODE_KINDS = [
  "scalar",
  "sequence",
  "mapping"
];
function compileStyleAliases(map2) {
  var result = {};
  if (map2 !== null) {
    Object.keys(map2).forEach(function(style) {
      map2[style].forEach(function(alias) {
        result[String(alias)] = style;
      });
    });
  }
  return result;
}
function Type$1(tag, options) {
  options = options || {};
  Object.keys(options).forEach(function(name) {
    if (TYPE_CONSTRUCTOR_OPTIONS.indexOf(name) === -1) {
      throw new exception('Unknown option "' + name + '" is met in definition of "' + tag + '" YAML type.');
    }
  });
  this.options = options;
  this.tag = tag;
  this.kind = options["kind"] || null;
  this.resolve = options["resolve"] || function() {
    return true;
  };
  this.construct = options["construct"] || function(data) {
    return data;
  };
  this.instanceOf = options["instanceOf"] || null;
  this.predicate = options["predicate"] || null;
  this.represent = options["represent"] || null;
  this.representName = options["representName"] || null;
  this.defaultStyle = options["defaultStyle"] || null;
  this.multi = options["multi"] || false;
  this.styleAliases = compileStyleAliases(options["styleAliases"] || null);
  if (YAML_NODE_KINDS.indexOf(this.kind) === -1) {
    throw new exception('Unknown kind "' + this.kind + '" is specified for "' + tag + '" YAML type.');
  }
}
var type = Type$1;
function compileList(schema2, name) {
  var result = [];
  schema2[name].forEach(function(currentType) {
    var newIndex = result.length;
    result.forEach(function(previousType, previousIndex) {
      if (previousType.tag === currentType.tag && previousType.kind === currentType.kind && previousType.multi === currentType.multi) {
        newIndex = previousIndex;
      }
    });
    result[newIndex] = currentType;
  });
  return result;
}
function compileMap() {
  var result = {
    scalar: {},
    sequence: {},
    mapping: {},
    fallback: {},
    multi: {
      scalar: [],
      sequence: [],
      mapping: [],
      fallback: []
    }
  }, index, length;
  function collectType(type2) {
    if (type2.multi) {
      result.multi[type2.kind].push(type2);
      result.multi["fallback"].push(type2);
    } else {
      result[type2.kind][type2.tag] = result["fallback"][type2.tag] = type2;
    }
  }
  for (index = 0, length = arguments.length; index < length; index += 1) {
    arguments[index].forEach(collectType);
  }
  return result;
}
function Schema$1(definition) {
  return this.extend(definition);
}
Schema$1.prototype.extend = function extend2(definition) {
  var implicit = [];
  var explicit = [];
  if (definition instanceof type) {
    explicit.push(definition);
  } else if (Array.isArray(definition)) {
    explicit = explicit.concat(definition);
  } else if (definition && (Array.isArray(definition.implicit) || Array.isArray(definition.explicit))) {
    if (definition.implicit)
      implicit = implicit.concat(definition.implicit);
    if (definition.explicit)
      explicit = explicit.concat(definition.explicit);
  } else {
    throw new exception("Schema.extend argument should be a Type, [ Type ], or a schema definition ({ implicit: [...], explicit: [...] })");
  }
  implicit.forEach(function(type$1) {
    if (!(type$1 instanceof type)) {
      throw new exception("Specified list of YAML types (or a single Type object) contains a non-Type object.");
    }
    if (type$1.loadKind && type$1.loadKind !== "scalar") {
      throw new exception("There is a non-scalar type in the implicit list of a schema. Implicit resolving of such types is not supported.");
    }
    if (type$1.multi) {
      throw new exception("There is a multi type in the implicit list of a schema. Multi tags can only be listed as explicit.");
    }
  });
  explicit.forEach(function(type$1) {
    if (!(type$1 instanceof type)) {
      throw new exception("Specified list of YAML types (or a single Type object) contains a non-Type object.");
    }
  });
  var result = Object.create(Schema$1.prototype);
  result.implicit = (this.implicit || []).concat(implicit);
  result.explicit = (this.explicit || []).concat(explicit);
  result.compiledImplicit = compileList(result, "implicit");
  result.compiledExplicit = compileList(result, "explicit");
  result.compiledTypeMap = compileMap(result.compiledImplicit, result.compiledExplicit);
  return result;
};
var schema = Schema$1;
var str = new type("tag:yaml.org,2002:str", {
  kind: "scalar",
  construct: function(data) {
    return data !== null ? data : "";
  }
});
var seq = new type("tag:yaml.org,2002:seq", {
  kind: "sequence",
  construct: function(data) {
    return data !== null ? data : [];
  }
});
var map = new type("tag:yaml.org,2002:map", {
  kind: "mapping",
  construct: function(data) {
    return data !== null ? data : {};
  }
});
var failsafe = new schema({
  explicit: [
    str,
    seq,
    map
  ]
});
function resolveYamlNull(data) {
  if (data === null)
    return true;
  var max = data.length;
  return max === 1 && data === "~" || max === 4 && (data === "null" || data === "Null" || data === "NULL");
}
function constructYamlNull() {
  return null;
}
function isNull(object) {
  return object === null;
}
var _null = new type("tag:yaml.org,2002:null", {
  kind: "scalar",
  resolve: resolveYamlNull,
  construct: constructYamlNull,
  predicate: isNull,
  represent: {
    canonical: function() {
      return "~";
    },
    lowercase: function() {
      return "null";
    },
    uppercase: function() {
      return "NULL";
    },
    camelcase: function() {
      return "Null";
    },
    empty: function() {
      return "";
    }
  },
  defaultStyle: "lowercase"
});
function resolveYamlBoolean(data) {
  if (data === null)
    return false;
  var max = data.length;
  return max === 4 && (data === "true" || data === "True" || data === "TRUE") || max === 5 && (data === "false" || data === "False" || data === "FALSE");
}
function constructYamlBoolean(data) {
  return data === "true" || data === "True" || data === "TRUE";
}
function isBoolean(object) {
  return Object.prototype.toString.call(object) === "[object Boolean]";
}
var bool = new type("tag:yaml.org,2002:bool", {
  kind: "scalar",
  resolve: resolveYamlBoolean,
  construct: constructYamlBoolean,
  predicate: isBoolean,
  represent: {
    lowercase: function(object) {
      return object ? "true" : "false";
    },
    uppercase: function(object) {
      return object ? "TRUE" : "FALSE";
    },
    camelcase: function(object) {
      return object ? "True" : "False";
    }
  },
  defaultStyle: "lowercase"
});
function isHexCode(c) {
  return 48 <= c && c <= 57 || 65 <= c && c <= 70 || 97 <= c && c <= 102;
}
function isOctCode(c) {
  return 48 <= c && c <= 55;
}
function isDecCode(c) {
  return 48 <= c && c <= 57;
}
function resolveYamlInteger(data) {
  if (data === null)
    return false;
  var max = data.length, index = 0, hasDigits = false, ch;
  if (!max)
    return false;
  ch = data[index];
  if (ch === "-" || ch === "+") {
    ch = data[++index];
  }
  if (ch === "0") {
    if (index + 1 === max)
      return true;
    ch = data[++index];
    if (ch === "b") {
      index++;
      for (; index < max; index++) {
        ch = data[index];
        if (ch === "_")
          continue;
        if (ch !== "0" && ch !== "1")
          return false;
        hasDigits = true;
      }
      return hasDigits && ch !== "_";
    }
    if (ch === "x") {
      index++;
      for (; index < max; index++) {
        ch = data[index];
        if (ch === "_")
          continue;
        if (!isHexCode(data.charCodeAt(index)))
          return false;
        hasDigits = true;
      }
      return hasDigits && ch !== "_";
    }
    if (ch === "o") {
      index++;
      for (; index < max; index++) {
        ch = data[index];
        if (ch === "_")
          continue;
        if (!isOctCode(data.charCodeAt(index)))
          return false;
        hasDigits = true;
      }
      return hasDigits && ch !== "_";
    }
  }
  if (ch === "_")
    return false;
  for (; index < max; index++) {
    ch = data[index];
    if (ch === "_")
      continue;
    if (!isDecCode(data.charCodeAt(index))) {
      return false;
    }
    hasDigits = true;
  }
  if (!hasDigits || ch === "_")
    return false;
  return true;
}
function constructYamlInteger(data) {
  var value = data, sign = 1, ch;
  if (value.indexOf("_") !== -1) {
    value = value.replace(/_/g, "");
  }
  ch = value[0];
  if (ch === "-" || ch === "+") {
    if (ch === "-")
      sign = -1;
    value = value.slice(1);
    ch = value[0];
  }
  if (value === "0")
    return 0;
  if (ch === "0") {
    if (value[1] === "b")
      return sign * parseInt(value.slice(2), 2);
    if (value[1] === "x")
      return sign * parseInt(value.slice(2), 16);
    if (value[1] === "o")
      return sign * parseInt(value.slice(2), 8);
  }
  return sign * parseInt(value, 10);
}
function isInteger(object) {
  return Object.prototype.toString.call(object) === "[object Number]" && (object % 1 === 0 && !common.isNegativeZero(object));
}
var int = new type("tag:yaml.org,2002:int", {
  kind: "scalar",
  resolve: resolveYamlInteger,
  construct: constructYamlInteger,
  predicate: isInteger,
  represent: {
    binary: function(obj) {
      return obj >= 0 ? "0b" + obj.toString(2) : "-0b" + obj.toString(2).slice(1);
    },
    octal: function(obj) {
      return obj >= 0 ? "0o" + obj.toString(8) : "-0o" + obj.toString(8).slice(1);
    },
    decimal: function(obj) {
      return obj.toString(10);
    },
    hexadecimal: function(obj) {
      return obj >= 0 ? "0x" + obj.toString(16).toUpperCase() : "-0x" + obj.toString(16).toUpperCase().slice(1);
    }
  },
  defaultStyle: "decimal",
  styleAliases: {
    binary: [2, "bin"],
    octal: [8, "oct"],
    decimal: [10, "dec"],
    hexadecimal: [16, "hex"]
  }
});
var YAML_FLOAT_PATTERN = new RegExp(
  "^(?:[-+]?(?:[0-9][0-9_]*)(?:\\.[0-9_]*)?(?:[eE][-+]?[0-9]+)?|\\.[0-9_]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"
);
function resolveYamlFloat(data) {
  if (data === null)
    return false;
  if (!YAML_FLOAT_PATTERN.test(data) || data[data.length - 1] === "_") {
    return false;
  }
  return true;
}
function constructYamlFloat(data) {
  var value, sign;
  value = data.replace(/_/g, "").toLowerCase();
  sign = value[0] === "-" ? -1 : 1;
  if ("+-".indexOf(value[0]) >= 0) {
    value = value.slice(1);
  }
  if (value === ".inf") {
    return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
  } else if (value === ".nan") {
    return NaN;
  }
  return sign * parseFloat(value, 10);
}
var SCIENTIFIC_WITHOUT_DOT = /^[-+]?[0-9]+e/;
function representYamlFloat(object, style) {
  var res;
  if (isNaN(object)) {
    switch (style) {
      case "lowercase":
        return ".nan";
      case "uppercase":
        return ".NAN";
      case "camelcase":
        return ".NaN";
    }
  } else if (Number.POSITIVE_INFINITY === object) {
    switch (style) {
      case "lowercase":
        return ".inf";
      case "uppercase":
        return ".INF";
      case "camelcase":
        return ".Inf";
    }
  } else if (Number.NEGATIVE_INFINITY === object) {
    switch (style) {
      case "lowercase":
        return "-.inf";
      case "uppercase":
        return "-.INF";
      case "camelcase":
        return "-.Inf";
    }
  } else if (common.isNegativeZero(object)) {
    return "-0.0";
  }
  res = object.toString(10);
  return SCIENTIFIC_WITHOUT_DOT.test(res) ? res.replace("e", ".e") : res;
}
function isFloat(object) {
  return Object.prototype.toString.call(object) === "[object Number]" && (object % 1 !== 0 || common.isNegativeZero(object));
}
var float = new type("tag:yaml.org,2002:float", {
  kind: "scalar",
  resolve: resolveYamlFloat,
  construct: constructYamlFloat,
  predicate: isFloat,
  represent: representYamlFloat,
  defaultStyle: "lowercase"
});
var json = failsafe.extend({
  implicit: [
    _null,
    bool,
    int,
    float
  ]
});
var core = json;
var YAML_DATE_REGEXP = new RegExp(
  "^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$"
);
var YAML_TIMESTAMP_REGEXP = new RegExp(
  "^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$"
);
function resolveYamlTimestamp(data) {
  if (data === null)
    return false;
  if (YAML_DATE_REGEXP.exec(data) !== null)
    return true;
  if (YAML_TIMESTAMP_REGEXP.exec(data) !== null)
    return true;
  return false;
}
function constructYamlTimestamp(data) {
  var match, year, month, day, hour, minute, second, fraction = 0, delta = null, tz_hour, tz_minute, date;
  match = YAML_DATE_REGEXP.exec(data);
  if (match === null)
    match = YAML_TIMESTAMP_REGEXP.exec(data);
  if (match === null)
    throw new Error("Date resolve error");
  year = +match[1];
  month = +match[2] - 1;
  day = +match[3];
  if (!match[4]) {
    return new Date(Date.UTC(year, month, day));
  }
  hour = +match[4];
  minute = +match[5];
  second = +match[6];
  if (match[7]) {
    fraction = match[7].slice(0, 3);
    while (fraction.length < 3) {
      fraction += "0";
    }
    fraction = +fraction;
  }
  if (match[9]) {
    tz_hour = +match[10];
    tz_minute = +(match[11] || 0);
    delta = (tz_hour * 60 + tz_minute) * 6e4;
    if (match[9] === "-")
      delta = -delta;
  }
  date = new Date(Date.UTC(year, month, day, hour, minute, second, fraction));
  if (delta)
    date.setTime(date.getTime() - delta);
  return date;
}
function representYamlTimestamp(object) {
  return object.toISOString();
}
var timestamp = new type("tag:yaml.org,2002:timestamp", {
  kind: "scalar",
  resolve: resolveYamlTimestamp,
  construct: constructYamlTimestamp,
  instanceOf: Date,
  represent: representYamlTimestamp
});
function resolveYamlMerge(data) {
  return data === "<<" || data === null;
}
var merge = new type("tag:yaml.org,2002:merge", {
  kind: "scalar",
  resolve: resolveYamlMerge
});
var BASE64_MAP = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=\n\r";
function resolveYamlBinary(data) {
  if (data === null)
    return false;
  var code, idx, bitlen = 0, max = data.length, map2 = BASE64_MAP;
  for (idx = 0; idx < max; idx++) {
    code = map2.indexOf(data.charAt(idx));
    if (code > 64)
      continue;
    if (code < 0)
      return false;
    bitlen += 6;
  }
  return bitlen % 8 === 0;
}
function constructYamlBinary(data) {
  var idx, tailbits, input = data.replace(/[\r\n=]/g, ""), max = input.length, map2 = BASE64_MAP, bits = 0, result = [];
  for (idx = 0; idx < max; idx++) {
    if (idx % 4 === 0 && idx) {
      result.push(bits >> 16 & 255);
      result.push(bits >> 8 & 255);
      result.push(bits & 255);
    }
    bits = bits << 6 | map2.indexOf(input.charAt(idx));
  }
  tailbits = max % 4 * 6;
  if (tailbits === 0) {
    result.push(bits >> 16 & 255);
    result.push(bits >> 8 & 255);
    result.push(bits & 255);
  } else if (tailbits === 18) {
    result.push(bits >> 10 & 255);
    result.push(bits >> 2 & 255);
  } else if (tailbits === 12) {
    result.push(bits >> 4 & 255);
  }
  return new Uint8Array(result);
}
function representYamlBinary(object) {
  var result = "", bits = 0, idx, tail, max = object.length, map2 = BASE64_MAP;
  for (idx = 0; idx < max; idx++) {
    if (idx % 3 === 0 && idx) {
      result += map2[bits >> 18 & 63];
      result += map2[bits >> 12 & 63];
      result += map2[bits >> 6 & 63];
      result += map2[bits & 63];
    }
    bits = (bits << 8) + object[idx];
  }
  tail = max % 3;
  if (tail === 0) {
    result += map2[bits >> 18 & 63];
    result += map2[bits >> 12 & 63];
    result += map2[bits >> 6 & 63];
    result += map2[bits & 63];
  } else if (tail === 2) {
    result += map2[bits >> 10 & 63];
    result += map2[bits >> 4 & 63];
    result += map2[bits << 2 & 63];
    result += map2[64];
  } else if (tail === 1) {
    result += map2[bits >> 2 & 63];
    result += map2[bits << 4 & 63];
    result += map2[64];
    result += map2[64];
  }
  return result;
}
function isBinary(obj) {
  return Object.prototype.toString.call(obj) === "[object Uint8Array]";
}
var binary = new type("tag:yaml.org,2002:binary", {
  kind: "scalar",
  resolve: resolveYamlBinary,
  construct: constructYamlBinary,
  predicate: isBinary,
  represent: representYamlBinary
});
var _hasOwnProperty$3 = Object.prototype.hasOwnProperty;
var _toString$2 = Object.prototype.toString;
function resolveYamlOmap(data) {
  if (data === null)
    return true;
  var objectKeys = [], index, length, pair, pairKey, pairHasKey, object = data;
  for (index = 0, length = object.length; index < length; index += 1) {
    pair = object[index];
    pairHasKey = false;
    if (_toString$2.call(pair) !== "[object Object]")
      return false;
    for (pairKey in pair) {
      if (_hasOwnProperty$3.call(pair, pairKey)) {
        if (!pairHasKey)
          pairHasKey = true;
        else
          return false;
      }
    }
    if (!pairHasKey)
      return false;
    if (objectKeys.indexOf(pairKey) === -1)
      objectKeys.push(pairKey);
    else
      return false;
  }
  return true;
}
function constructYamlOmap(data) {
  return data !== null ? data : [];
}
var omap = new type("tag:yaml.org,2002:omap", {
  kind: "sequence",
  resolve: resolveYamlOmap,
  construct: constructYamlOmap
});
var _toString$1 = Object.prototype.toString;
function resolveYamlPairs(data) {
  if (data === null)
    return true;
  var index, length, pair, keys, result, object = data;
  result = new Array(object.length);
  for (index = 0, length = object.length; index < length; index += 1) {
    pair = object[index];
    if (_toString$1.call(pair) !== "[object Object]")
      return false;
    keys = Object.keys(pair);
    if (keys.length !== 1)
      return false;
    result[index] = [keys[0], pair[keys[0]]];
  }
  return true;
}
function constructYamlPairs(data) {
  if (data === null)
    return [];
  var index, length, pair, keys, result, object = data;
  result = new Array(object.length);
  for (index = 0, length = object.length; index < length; index += 1) {
    pair = object[index];
    keys = Object.keys(pair);
    result[index] = [keys[0], pair[keys[0]]];
  }
  return result;
}
var pairs = new type("tag:yaml.org,2002:pairs", {
  kind: "sequence",
  resolve: resolveYamlPairs,
  construct: constructYamlPairs
});
var _hasOwnProperty$2 = Object.prototype.hasOwnProperty;
function resolveYamlSet(data) {
  if (data === null)
    return true;
  var key, object = data;
  for (key in object) {
    if (_hasOwnProperty$2.call(object, key)) {
      if (object[key] !== null)
        return false;
    }
  }
  return true;
}
function constructYamlSet(data) {
  return data !== null ? data : {};
}
var set = new type("tag:yaml.org,2002:set", {
  kind: "mapping",
  resolve: resolveYamlSet,
  construct: constructYamlSet
});
var _default = core.extend({
  implicit: [
    timestamp,
    merge
  ],
  explicit: [
    binary,
    omap,
    pairs,
    set
  ]
});
var _hasOwnProperty$1 = Object.prototype.hasOwnProperty;
var CONTEXT_FLOW_IN = 1;
var CONTEXT_FLOW_OUT = 2;
var CONTEXT_BLOCK_IN = 3;
var CONTEXT_BLOCK_OUT = 4;
var CHOMPING_CLIP = 1;
var CHOMPING_STRIP = 2;
var CHOMPING_KEEP = 3;
var PATTERN_NON_PRINTABLE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/;
var PATTERN_NON_ASCII_LINE_BREAKS = /[\x85\u2028\u2029]/;
var PATTERN_FLOW_INDICATORS = /[,\[\]\{\}]/;
var PATTERN_TAG_HANDLE = /^(?:!|!!|![a-z\-]+!)$/i;
var PATTERN_TAG_URI = /^(?:!|[^,\[\]\{\}])(?:%[0-9a-f]{2}|[0-9a-z\-#;\/\?:@&=\+\$,_\.!~\*'\(\)\[\]])*$/i;
function _class(obj) {
  return Object.prototype.toString.call(obj);
}
function is_EOL(c) {
  return c === 10 || c === 13;
}
function is_WHITE_SPACE(c) {
  return c === 9 || c === 32;
}
function is_WS_OR_EOL(c) {
  return c === 9 || c === 32 || c === 10 || c === 13;
}
function is_FLOW_INDICATOR(c) {
  return c === 44 || c === 91 || c === 93 || c === 123 || c === 125;
}
function fromHexCode(c) {
  var lc;
  if (48 <= c && c <= 57) {
    return c - 48;
  }
  lc = c | 32;
  if (97 <= lc && lc <= 102) {
    return lc - 97 + 10;
  }
  return -1;
}
function escapedHexLen(c) {
  if (c === 120) {
    return 2;
  }
  if (c === 117) {
    return 4;
  }
  if (c === 85) {
    return 8;
  }
  return 0;
}
function fromDecimalCode(c) {
  if (48 <= c && c <= 57) {
    return c - 48;
  }
  return -1;
}
function simpleEscapeSequence(c) {
  return c === 48 ? "\0" : c === 97 ? "\x07" : c === 98 ? "\b" : c === 116 ? "	" : c === 9 ? "	" : c === 110 ? "\n" : c === 118 ? "\v" : c === 102 ? "\f" : c === 114 ? "\r" : c === 101 ? "\x1B" : c === 32 ? " " : c === 34 ? '"' : c === 47 ? "/" : c === 92 ? "\\" : c === 78 ? "\x85" : c === 95 ? "\xA0" : c === 76 ? "\u2028" : c === 80 ? "\u2029" : "";
}
function charFromCodepoint(c) {
  if (c <= 65535) {
    return String.fromCharCode(c);
  }
  return String.fromCharCode(
    (c - 65536 >> 10) + 55296,
    (c - 65536 & 1023) + 56320
  );
}
var simpleEscapeCheck = new Array(256);
var simpleEscapeMap = new Array(256);
for (i = 0; i < 256; i++) {
  simpleEscapeCheck[i] = simpleEscapeSequence(i) ? 1 : 0;
  simpleEscapeMap[i] = simpleEscapeSequence(i);
}
var i;
function State$1(input, options) {
  this.input = input;
  this.filename = options["filename"] || null;
  this.schema = options["schema"] || _default;
  this.onWarning = options["onWarning"] || null;
  this.legacy = options["legacy"] || false;
  this.json = options["json"] || false;
  this.listener = options["listener"] || null;
  this.implicitTypes = this.schema.compiledImplicit;
  this.typeMap = this.schema.compiledTypeMap;
  this.length = input.length;
  this.position = 0;
  this.line = 0;
  this.lineStart = 0;
  this.lineIndent = 0;
  this.firstTabInLine = -1;
  this.documents = [];
}
function generateError(state, message) {
  var mark = {
    name: state.filename,
    buffer: state.input.slice(0, -1),
    position: state.position,
    line: state.line,
    column: state.position - state.lineStart
  };
  mark.snippet = snippet(mark);
  return new exception(message, mark);
}
function throwError(state, message) {
  throw generateError(state, message);
}
function throwWarning(state, message) {
  if (state.onWarning) {
    state.onWarning.call(null, generateError(state, message));
  }
}
var directiveHandlers = {
  YAML: function handleYamlDirective(state, name, args) {
    var match, major, minor;
    if (state.version !== null) {
      throwError(state, "duplication of %YAML directive");
    }
    if (args.length !== 1) {
      throwError(state, "YAML directive accepts exactly one argument");
    }
    match = /^([0-9]+)\.([0-9]+)$/.exec(args[0]);
    if (match === null) {
      throwError(state, "ill-formed argument of the YAML directive");
    }
    major = parseInt(match[1], 10);
    minor = parseInt(match[2], 10);
    if (major !== 1) {
      throwError(state, "unacceptable YAML version of the document");
    }
    state.version = args[0];
    state.checkLineBreaks = minor < 2;
    if (minor !== 1 && minor !== 2) {
      throwWarning(state, "unsupported YAML version of the document");
    }
  },
  TAG: function handleTagDirective(state, name, args) {
    var handle, prefix;
    if (args.length !== 2) {
      throwError(state, "TAG directive accepts exactly two arguments");
    }
    handle = args[0];
    prefix = args[1];
    if (!PATTERN_TAG_HANDLE.test(handle)) {
      throwError(state, "ill-formed tag handle (first argument) of the TAG directive");
    }
    if (_hasOwnProperty$1.call(state.tagMap, handle)) {
      throwError(state, 'there is a previously declared suffix for "' + handle + '" tag handle');
    }
    if (!PATTERN_TAG_URI.test(prefix)) {
      throwError(state, "ill-formed tag prefix (second argument) of the TAG directive");
    }
    try {
      prefix = decodeURIComponent(prefix);
    } catch (err) {
      throwError(state, "tag prefix is malformed: " + prefix);
    }
    state.tagMap[handle] = prefix;
  }
};
function captureSegment(state, start, end, checkJson) {
  var _position, _length, _character, _result;
  if (start < end) {
    _result = state.input.slice(start, end);
    if (checkJson) {
      for (_position = 0, _length = _result.length; _position < _length; _position += 1) {
        _character = _result.charCodeAt(_position);
        if (!(_character === 9 || 32 <= _character && _character <= 1114111)) {
          throwError(state, "expected valid JSON character");
        }
      }
    } else if (PATTERN_NON_PRINTABLE.test(_result)) {
      throwError(state, "the stream contains non-printable characters");
    }
    state.result += _result;
  }
}
function mergeMappings(state, destination, source, overridableKeys) {
  var sourceKeys, key, index, quantity;
  if (!common.isObject(source)) {
    throwError(state, "cannot merge mappings; the provided source object is unacceptable");
  }
  sourceKeys = Object.keys(source);
  for (index = 0, quantity = sourceKeys.length; index < quantity; index += 1) {
    key = sourceKeys[index];
    if (!_hasOwnProperty$1.call(destination, key)) {
      destination[key] = source[key];
      overridableKeys[key] = true;
    }
  }
}
function storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, valueNode, startLine, startLineStart, startPos) {
  var index, quantity;
  if (Array.isArray(keyNode)) {
    keyNode = Array.prototype.slice.call(keyNode);
    for (index = 0, quantity = keyNode.length; index < quantity; index += 1) {
      if (Array.isArray(keyNode[index])) {
        throwError(state, "nested arrays are not supported inside keys");
      }
      if (typeof keyNode === "object" && _class(keyNode[index]) === "[object Object]") {
        keyNode[index] = "[object Object]";
      }
    }
  }
  if (typeof keyNode === "object" && _class(keyNode) === "[object Object]") {
    keyNode = "[object Object]";
  }
  keyNode = String(keyNode);
  if (_result === null) {
    _result = {};
  }
  if (keyTag === "tag:yaml.org,2002:merge") {
    if (Array.isArray(valueNode)) {
      for (index = 0, quantity = valueNode.length; index < quantity; index += 1) {
        mergeMappings(state, _result, valueNode[index], overridableKeys);
      }
    } else {
      mergeMappings(state, _result, valueNode, overridableKeys);
    }
  } else {
    if (!state.json && !_hasOwnProperty$1.call(overridableKeys, keyNode) && _hasOwnProperty$1.call(_result, keyNode)) {
      state.line = startLine || state.line;
      state.lineStart = startLineStart || state.lineStart;
      state.position = startPos || state.position;
      throwError(state, "duplicated mapping key");
    }
    if (keyNode === "__proto__") {
      Object.defineProperty(_result, keyNode, {
        configurable: true,
        enumerable: true,
        writable: true,
        value: valueNode
      });
    } else {
      _result[keyNode] = valueNode;
    }
    delete overridableKeys[keyNode];
  }
  return _result;
}
function readLineBreak(state) {
  var ch;
  ch = state.input.charCodeAt(state.position);
  if (ch === 10) {
    state.position++;
  } else if (ch === 13) {
    state.position++;
    if (state.input.charCodeAt(state.position) === 10) {
      state.position++;
    }
  } else {
    throwError(state, "a line break is expected");
  }
  state.line += 1;
  state.lineStart = state.position;
  state.firstTabInLine = -1;
}
function skipSeparationSpace(state, allowComments, checkIndent) {
  var lineBreaks = 0, ch = state.input.charCodeAt(state.position);
  while (ch !== 0) {
    while (is_WHITE_SPACE(ch)) {
      if (ch === 9 && state.firstTabInLine === -1) {
        state.firstTabInLine = state.position;
      }
      ch = state.input.charCodeAt(++state.position);
    }
    if (allowComments && ch === 35) {
      do {
        ch = state.input.charCodeAt(++state.position);
      } while (ch !== 10 && ch !== 13 && ch !== 0);
    }
    if (is_EOL(ch)) {
      readLineBreak(state);
      ch = state.input.charCodeAt(state.position);
      lineBreaks++;
      state.lineIndent = 0;
      while (ch === 32) {
        state.lineIndent++;
        ch = state.input.charCodeAt(++state.position);
      }
    } else {
      break;
    }
  }
  if (checkIndent !== -1 && lineBreaks !== 0 && state.lineIndent < checkIndent) {
    throwWarning(state, "deficient indentation");
  }
  return lineBreaks;
}
function testDocumentSeparator(state) {
  var _position = state.position, ch;
  ch = state.input.charCodeAt(_position);
  if ((ch === 45 || ch === 46) && ch === state.input.charCodeAt(_position + 1) && ch === state.input.charCodeAt(_position + 2)) {
    _position += 3;
    ch = state.input.charCodeAt(_position);
    if (ch === 0 || is_WS_OR_EOL(ch)) {
      return true;
    }
  }
  return false;
}
function writeFoldedLines(state, count) {
  if (count === 1) {
    state.result += " ";
  } else if (count > 1) {
    state.result += common.repeat("\n", count - 1);
  }
}
function readPlainScalar(state, nodeIndent, withinFlowCollection) {
  var preceding, following, captureStart, captureEnd, hasPendingContent, _line, _lineStart, _lineIndent, _kind = state.kind, _result = state.result, ch;
  ch = state.input.charCodeAt(state.position);
  if (is_WS_OR_EOL(ch) || is_FLOW_INDICATOR(ch) || ch === 35 || ch === 38 || ch === 42 || ch === 33 || ch === 124 || ch === 62 || ch === 39 || ch === 34 || ch === 37 || ch === 64 || ch === 96) {
    return false;
  }
  if (ch === 63 || ch === 45) {
    following = state.input.charCodeAt(state.position + 1);
    if (is_WS_OR_EOL(following) || withinFlowCollection && is_FLOW_INDICATOR(following)) {
      return false;
    }
  }
  state.kind = "scalar";
  state.result = "";
  captureStart = captureEnd = state.position;
  hasPendingContent = false;
  while (ch !== 0) {
    if (ch === 58) {
      following = state.input.charCodeAt(state.position + 1);
      if (is_WS_OR_EOL(following) || withinFlowCollection && is_FLOW_INDICATOR(following)) {
        break;
      }
    } else if (ch === 35) {
      preceding = state.input.charCodeAt(state.position - 1);
      if (is_WS_OR_EOL(preceding)) {
        break;
      }
    } else if (state.position === state.lineStart && testDocumentSeparator(state) || withinFlowCollection && is_FLOW_INDICATOR(ch)) {
      break;
    } else if (is_EOL(ch)) {
      _line = state.line;
      _lineStart = state.lineStart;
      _lineIndent = state.lineIndent;
      skipSeparationSpace(state, false, -1);
      if (state.lineIndent >= nodeIndent) {
        hasPendingContent = true;
        ch = state.input.charCodeAt(state.position);
        continue;
      } else {
        state.position = captureEnd;
        state.line = _line;
        state.lineStart = _lineStart;
        state.lineIndent = _lineIndent;
        break;
      }
    }
    if (hasPendingContent) {
      captureSegment(state, captureStart, captureEnd, false);
      writeFoldedLines(state, state.line - _line);
      captureStart = captureEnd = state.position;
      hasPendingContent = false;
    }
    if (!is_WHITE_SPACE(ch)) {
      captureEnd = state.position + 1;
    }
    ch = state.input.charCodeAt(++state.position);
  }
  captureSegment(state, captureStart, captureEnd, false);
  if (state.result) {
    return true;
  }
  state.kind = _kind;
  state.result = _result;
  return false;
}
function readSingleQuotedScalar(state, nodeIndent) {
  var ch, captureStart, captureEnd;
  ch = state.input.charCodeAt(state.position);
  if (ch !== 39) {
    return false;
  }
  state.kind = "scalar";
  state.result = "";
  state.position++;
  captureStart = captureEnd = state.position;
  while ((ch = state.input.charCodeAt(state.position)) !== 0) {
    if (ch === 39) {
      captureSegment(state, captureStart, state.position, true);
      ch = state.input.charCodeAt(++state.position);
      if (ch === 39) {
        captureStart = state.position;
        state.position++;
        captureEnd = state.position;
      } else {
        return true;
      }
    } else if (is_EOL(ch)) {
      captureSegment(state, captureStart, captureEnd, true);
      writeFoldedLines(state, skipSeparationSpace(state, false, nodeIndent));
      captureStart = captureEnd = state.position;
    } else if (state.position === state.lineStart && testDocumentSeparator(state)) {
      throwError(state, "unexpected end of the document within a single quoted scalar");
    } else {
      state.position++;
      captureEnd = state.position;
    }
  }
  throwError(state, "unexpected end of the stream within a single quoted scalar");
}
function readDoubleQuotedScalar(state, nodeIndent) {
  var captureStart, captureEnd, hexLength, hexResult, tmp, ch;
  ch = state.input.charCodeAt(state.position);
  if (ch !== 34) {
    return false;
  }
  state.kind = "scalar";
  state.result = "";
  state.position++;
  captureStart = captureEnd = state.position;
  while ((ch = state.input.charCodeAt(state.position)) !== 0) {
    if (ch === 34) {
      captureSegment(state, captureStart, state.position, true);
      state.position++;
      return true;
    } else if (ch === 92) {
      captureSegment(state, captureStart, state.position, true);
      ch = state.input.charCodeAt(++state.position);
      if (is_EOL(ch)) {
        skipSeparationSpace(state, false, nodeIndent);
      } else if (ch < 256 && simpleEscapeCheck[ch]) {
        state.result += simpleEscapeMap[ch];
        state.position++;
      } else if ((tmp = escapedHexLen(ch)) > 0) {
        hexLength = tmp;
        hexResult = 0;
        for (; hexLength > 0; hexLength--) {
          ch = state.input.charCodeAt(++state.position);
          if ((tmp = fromHexCode(ch)) >= 0) {
            hexResult = (hexResult << 4) + tmp;
          } else {
            throwError(state, "expected hexadecimal character");
          }
        }
        state.result += charFromCodepoint(hexResult);
        state.position++;
      } else {
        throwError(state, "unknown escape sequence");
      }
      captureStart = captureEnd = state.position;
    } else if (is_EOL(ch)) {
      captureSegment(state, captureStart, captureEnd, true);
      writeFoldedLines(state, skipSeparationSpace(state, false, nodeIndent));
      captureStart = captureEnd = state.position;
    } else if (state.position === state.lineStart && testDocumentSeparator(state)) {
      throwError(state, "unexpected end of the document within a double quoted scalar");
    } else {
      state.position++;
      captureEnd = state.position;
    }
  }
  throwError(state, "unexpected end of the stream within a double quoted scalar");
}
function readFlowCollection(state, nodeIndent) {
  var readNext = true, _line, _lineStart, _pos, _tag = state.tag, _result, _anchor = state.anchor, following, terminator, isPair, isExplicitPair, isMapping, overridableKeys = /* @__PURE__ */ Object.create(null), keyNode, keyTag, valueNode, ch;
  ch = state.input.charCodeAt(state.position);
  if (ch === 91) {
    terminator = 93;
    isMapping = false;
    _result = [];
  } else if (ch === 123) {
    terminator = 125;
    isMapping = true;
    _result = {};
  } else {
    return false;
  }
  if (state.anchor !== null) {
    state.anchorMap[state.anchor] = _result;
  }
  ch = state.input.charCodeAt(++state.position);
  while (ch !== 0) {
    skipSeparationSpace(state, true, nodeIndent);
    ch = state.input.charCodeAt(state.position);
    if (ch === terminator) {
      state.position++;
      state.tag = _tag;
      state.anchor = _anchor;
      state.kind = isMapping ? "mapping" : "sequence";
      state.result = _result;
      return true;
    } else if (!readNext) {
      throwError(state, "missed comma between flow collection entries");
    } else if (ch === 44) {
      throwError(state, "expected the node content, but found ','");
    }
    keyTag = keyNode = valueNode = null;
    isPair = isExplicitPair = false;
    if (ch === 63) {
      following = state.input.charCodeAt(state.position + 1);
      if (is_WS_OR_EOL(following)) {
        isPair = isExplicitPair = true;
        state.position++;
        skipSeparationSpace(state, true, nodeIndent);
      }
    }
    _line = state.line;
    _lineStart = state.lineStart;
    _pos = state.position;
    composeNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true);
    keyTag = state.tag;
    keyNode = state.result;
    skipSeparationSpace(state, true, nodeIndent);
    ch = state.input.charCodeAt(state.position);
    if ((isExplicitPair || state.line === _line) && ch === 58) {
      isPair = true;
      ch = state.input.charCodeAt(++state.position);
      skipSeparationSpace(state, true, nodeIndent);
      composeNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true);
      valueNode = state.result;
    }
    if (isMapping) {
      storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, valueNode, _line, _lineStart, _pos);
    } else if (isPair) {
      _result.push(storeMappingPair(state, null, overridableKeys, keyTag, keyNode, valueNode, _line, _lineStart, _pos));
    } else {
      _result.push(keyNode);
    }
    skipSeparationSpace(state, true, nodeIndent);
    ch = state.input.charCodeAt(state.position);
    if (ch === 44) {
      readNext = true;
      ch = state.input.charCodeAt(++state.position);
    } else {
      readNext = false;
    }
  }
  throwError(state, "unexpected end of the stream within a flow collection");
}
function readBlockScalar(state, nodeIndent) {
  var captureStart, folding, chomping = CHOMPING_CLIP, didReadContent = false, detectedIndent = false, textIndent = nodeIndent, emptyLines = 0, atMoreIndented = false, tmp, ch;
  ch = state.input.charCodeAt(state.position);
  if (ch === 124) {
    folding = false;
  } else if (ch === 62) {
    folding = true;
  } else {
    return false;
  }
  state.kind = "scalar";
  state.result = "";
  while (ch !== 0) {
    ch = state.input.charCodeAt(++state.position);
    if (ch === 43 || ch === 45) {
      if (CHOMPING_CLIP === chomping) {
        chomping = ch === 43 ? CHOMPING_KEEP : CHOMPING_STRIP;
      } else {
        throwError(state, "repeat of a chomping mode identifier");
      }
    } else if ((tmp = fromDecimalCode(ch)) >= 0) {
      if (tmp === 0) {
        throwError(state, "bad explicit indentation width of a block scalar; it cannot be less than one");
      } else if (!detectedIndent) {
        textIndent = nodeIndent + tmp - 1;
        detectedIndent = true;
      } else {
        throwError(state, "repeat of an indentation width identifier");
      }
    } else {
      break;
    }
  }
  if (is_WHITE_SPACE(ch)) {
    do {
      ch = state.input.charCodeAt(++state.position);
    } while (is_WHITE_SPACE(ch));
    if (ch === 35) {
      do {
        ch = state.input.charCodeAt(++state.position);
      } while (!is_EOL(ch) && ch !== 0);
    }
  }
  while (ch !== 0) {
    readLineBreak(state);
    state.lineIndent = 0;
    ch = state.input.charCodeAt(state.position);
    while ((!detectedIndent || state.lineIndent < textIndent) && ch === 32) {
      state.lineIndent++;
      ch = state.input.charCodeAt(++state.position);
    }
    if (!detectedIndent && state.lineIndent > textIndent) {
      textIndent = state.lineIndent;
    }
    if (is_EOL(ch)) {
      emptyLines++;
      continue;
    }
    if (state.lineIndent < textIndent) {
      if (chomping === CHOMPING_KEEP) {
        state.result += common.repeat("\n", didReadContent ? 1 + emptyLines : emptyLines);
      } else if (chomping === CHOMPING_CLIP) {
        if (didReadContent) {
          state.result += "\n";
        }
      }
      break;
    }
    if (folding) {
      if (is_WHITE_SPACE(ch)) {
        atMoreIndented = true;
        state.result += common.repeat("\n", didReadContent ? 1 + emptyLines : emptyLines);
      } else if (atMoreIndented) {
        atMoreIndented = false;
        state.result += common.repeat("\n", emptyLines + 1);
      } else if (emptyLines === 0) {
        if (didReadContent) {
          state.result += " ";
        }
      } else {
        state.result += common.repeat("\n", emptyLines);
      }
    } else {
      state.result += common.repeat("\n", didReadContent ? 1 + emptyLines : emptyLines);
    }
    didReadContent = true;
    detectedIndent = true;
    emptyLines = 0;
    captureStart = state.position;
    while (!is_EOL(ch) && ch !== 0) {
      ch = state.input.charCodeAt(++state.position);
    }
    captureSegment(state, captureStart, state.position, false);
  }
  return true;
}
function readBlockSequence(state, nodeIndent) {
  var _line, _tag = state.tag, _anchor = state.anchor, _result = [], following, detected = false, ch;
  if (state.firstTabInLine !== -1)
    return false;
  if (state.anchor !== null) {
    state.anchorMap[state.anchor] = _result;
  }
  ch = state.input.charCodeAt(state.position);
  while (ch !== 0) {
    if (state.firstTabInLine !== -1) {
      state.position = state.firstTabInLine;
      throwError(state, "tab characters must not be used in indentation");
    }
    if (ch !== 45) {
      break;
    }
    following = state.input.charCodeAt(state.position + 1);
    if (!is_WS_OR_EOL(following)) {
      break;
    }
    detected = true;
    state.position++;
    if (skipSeparationSpace(state, true, -1)) {
      if (state.lineIndent <= nodeIndent) {
        _result.push(null);
        ch = state.input.charCodeAt(state.position);
        continue;
      }
    }
    _line = state.line;
    composeNode(state, nodeIndent, CONTEXT_BLOCK_IN, false, true);
    _result.push(state.result);
    skipSeparationSpace(state, true, -1);
    ch = state.input.charCodeAt(state.position);
    if ((state.line === _line || state.lineIndent > nodeIndent) && ch !== 0) {
      throwError(state, "bad indentation of a sequence entry");
    } else if (state.lineIndent < nodeIndent) {
      break;
    }
  }
  if (detected) {
    state.tag = _tag;
    state.anchor = _anchor;
    state.kind = "sequence";
    state.result = _result;
    return true;
  }
  return false;
}
function readBlockMapping(state, nodeIndent, flowIndent) {
  var following, allowCompact, _line, _keyLine, _keyLineStart, _keyPos, _tag = state.tag, _anchor = state.anchor, _result = {}, overridableKeys = /* @__PURE__ */ Object.create(null), keyTag = null, keyNode = null, valueNode = null, atExplicitKey = false, detected = false, ch;
  if (state.firstTabInLine !== -1)
    return false;
  if (state.anchor !== null) {
    state.anchorMap[state.anchor] = _result;
  }
  ch = state.input.charCodeAt(state.position);
  while (ch !== 0) {
    if (!atExplicitKey && state.firstTabInLine !== -1) {
      state.position = state.firstTabInLine;
      throwError(state, "tab characters must not be used in indentation");
    }
    following = state.input.charCodeAt(state.position + 1);
    _line = state.line;
    if ((ch === 63 || ch === 58) && is_WS_OR_EOL(following)) {
      if (ch === 63) {
        if (atExplicitKey) {
          storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, null, _keyLine, _keyLineStart, _keyPos);
          keyTag = keyNode = valueNode = null;
        }
        detected = true;
        atExplicitKey = true;
        allowCompact = true;
      } else if (atExplicitKey) {
        atExplicitKey = false;
        allowCompact = true;
      } else {
        throwError(state, "incomplete explicit mapping pair; a key node is missed; or followed by a non-tabulated empty line");
      }
      state.position += 1;
      ch = following;
    } else {
      _keyLine = state.line;
      _keyLineStart = state.lineStart;
      _keyPos = state.position;
      if (!composeNode(state, flowIndent, CONTEXT_FLOW_OUT, false, true)) {
        break;
      }
      if (state.line === _line) {
        ch = state.input.charCodeAt(state.position);
        while (is_WHITE_SPACE(ch)) {
          ch = state.input.charCodeAt(++state.position);
        }
        if (ch === 58) {
          ch = state.input.charCodeAt(++state.position);
          if (!is_WS_OR_EOL(ch)) {
            throwError(state, "a whitespace character is expected after the key-value separator within a block mapping");
          }
          if (atExplicitKey) {
            storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, null, _keyLine, _keyLineStart, _keyPos);
            keyTag = keyNode = valueNode = null;
          }
          detected = true;
          atExplicitKey = false;
          allowCompact = false;
          keyTag = state.tag;
          keyNode = state.result;
        } else if (detected) {
          throwError(state, "can not read an implicit mapping pair; a colon is missed");
        } else {
          state.tag = _tag;
          state.anchor = _anchor;
          return true;
        }
      } else if (detected) {
        throwError(state, "can not read a block mapping entry; a multiline key may not be an implicit key");
      } else {
        state.tag = _tag;
        state.anchor = _anchor;
        return true;
      }
    }
    if (state.line === _line || state.lineIndent > nodeIndent) {
      if (atExplicitKey) {
        _keyLine = state.line;
        _keyLineStart = state.lineStart;
        _keyPos = state.position;
      }
      if (composeNode(state, nodeIndent, CONTEXT_BLOCK_OUT, true, allowCompact)) {
        if (atExplicitKey) {
          keyNode = state.result;
        } else {
          valueNode = state.result;
        }
      }
      if (!atExplicitKey) {
        storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, valueNode, _keyLine, _keyLineStart, _keyPos);
        keyTag = keyNode = valueNode = null;
      }
      skipSeparationSpace(state, true, -1);
      ch = state.input.charCodeAt(state.position);
    }
    if ((state.line === _line || state.lineIndent > nodeIndent) && ch !== 0) {
      throwError(state, "bad indentation of a mapping entry");
    } else if (state.lineIndent < nodeIndent) {
      break;
    }
  }
  if (atExplicitKey) {
    storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, null, _keyLine, _keyLineStart, _keyPos);
  }
  if (detected) {
    state.tag = _tag;
    state.anchor = _anchor;
    state.kind = "mapping";
    state.result = _result;
  }
  return detected;
}
function readTagProperty(state) {
  var _position, isVerbatim = false, isNamed = false, tagHandle, tagName, ch;
  ch = state.input.charCodeAt(state.position);
  if (ch !== 33)
    return false;
  if (state.tag !== null) {
    throwError(state, "duplication of a tag property");
  }
  ch = state.input.charCodeAt(++state.position);
  if (ch === 60) {
    isVerbatim = true;
    ch = state.input.charCodeAt(++state.position);
  } else if (ch === 33) {
    isNamed = true;
    tagHandle = "!!";
    ch = state.input.charCodeAt(++state.position);
  } else {
    tagHandle = "!";
  }
  _position = state.position;
  if (isVerbatim) {
    do {
      ch = state.input.charCodeAt(++state.position);
    } while (ch !== 0 && ch !== 62);
    if (state.position < state.length) {
      tagName = state.input.slice(_position, state.position);
      ch = state.input.charCodeAt(++state.position);
    } else {
      throwError(state, "unexpected end of the stream within a verbatim tag");
    }
  } else {
    while (ch !== 0 && !is_WS_OR_EOL(ch)) {
      if (ch === 33) {
        if (!isNamed) {
          tagHandle = state.input.slice(_position - 1, state.position + 1);
          if (!PATTERN_TAG_HANDLE.test(tagHandle)) {
            throwError(state, "named tag handle cannot contain such characters");
          }
          isNamed = true;
          _position = state.position + 1;
        } else {
          throwError(state, "tag suffix cannot contain exclamation marks");
        }
      }
      ch = state.input.charCodeAt(++state.position);
    }
    tagName = state.input.slice(_position, state.position);
    if (PATTERN_FLOW_INDICATORS.test(tagName)) {
      throwError(state, "tag suffix cannot contain flow indicator characters");
    }
  }
  if (tagName && !PATTERN_TAG_URI.test(tagName)) {
    throwError(state, "tag name cannot contain such characters: " + tagName);
  }
  try {
    tagName = decodeURIComponent(tagName);
  } catch (err) {
    throwError(state, "tag name is malformed: " + tagName);
  }
  if (isVerbatim) {
    state.tag = tagName;
  } else if (_hasOwnProperty$1.call(state.tagMap, tagHandle)) {
    state.tag = state.tagMap[tagHandle] + tagName;
  } else if (tagHandle === "!") {
    state.tag = "!" + tagName;
  } else if (tagHandle === "!!") {
    state.tag = "tag:yaml.org,2002:" + tagName;
  } else {
    throwError(state, 'undeclared tag handle "' + tagHandle + '"');
  }
  return true;
}
function readAnchorProperty(state) {
  var _position, ch;
  ch = state.input.charCodeAt(state.position);
  if (ch !== 38)
    return false;
  if (state.anchor !== null) {
    throwError(state, "duplication of an anchor property");
  }
  ch = state.input.charCodeAt(++state.position);
  _position = state.position;
  while (ch !== 0 && !is_WS_OR_EOL(ch) && !is_FLOW_INDICATOR(ch)) {
    ch = state.input.charCodeAt(++state.position);
  }
  if (state.position === _position) {
    throwError(state, "name of an anchor node must contain at least one character");
  }
  state.anchor = state.input.slice(_position, state.position);
  return true;
}
function readAlias(state) {
  var _position, alias, ch;
  ch = state.input.charCodeAt(state.position);
  if (ch !== 42)
    return false;
  ch = state.input.charCodeAt(++state.position);
  _position = state.position;
  while (ch !== 0 && !is_WS_OR_EOL(ch) && !is_FLOW_INDICATOR(ch)) {
    ch = state.input.charCodeAt(++state.position);
  }
  if (state.position === _position) {
    throwError(state, "name of an alias node must contain at least one character");
  }
  alias = state.input.slice(_position, state.position);
  if (!_hasOwnProperty$1.call(state.anchorMap, alias)) {
    throwError(state, 'unidentified alias "' + alias + '"');
  }
  state.result = state.anchorMap[alias];
  skipSeparationSpace(state, true, -1);
  return true;
}
function composeNode(state, parentIndent, nodeContext, allowToSeek, allowCompact) {
  var allowBlockStyles, allowBlockScalars, allowBlockCollections, indentStatus = 1, atNewLine = false, hasContent = false, typeIndex, typeQuantity, typeList, type2, flowIndent, blockIndent;
  if (state.listener !== null) {
    state.listener("open", state);
  }
  state.tag = null;
  state.anchor = null;
  state.kind = null;
  state.result = null;
  allowBlockStyles = allowBlockScalars = allowBlockCollections = CONTEXT_BLOCK_OUT === nodeContext || CONTEXT_BLOCK_IN === nodeContext;
  if (allowToSeek) {
    if (skipSeparationSpace(state, true, -1)) {
      atNewLine = true;
      if (state.lineIndent > parentIndent) {
        indentStatus = 1;
      } else if (state.lineIndent === parentIndent) {
        indentStatus = 0;
      } else if (state.lineIndent < parentIndent) {
        indentStatus = -1;
      }
    }
  }
  if (indentStatus === 1) {
    while (readTagProperty(state) || readAnchorProperty(state)) {
      if (skipSeparationSpace(state, true, -1)) {
        atNewLine = true;
        allowBlockCollections = allowBlockStyles;
        if (state.lineIndent > parentIndent) {
          indentStatus = 1;
        } else if (state.lineIndent === parentIndent) {
          indentStatus = 0;
        } else if (state.lineIndent < parentIndent) {
          indentStatus = -1;
        }
      } else {
        allowBlockCollections = false;
      }
    }
  }
  if (allowBlockCollections) {
    allowBlockCollections = atNewLine || allowCompact;
  }
  if (indentStatus === 1 || CONTEXT_BLOCK_OUT === nodeContext) {
    if (CONTEXT_FLOW_IN === nodeContext || CONTEXT_FLOW_OUT === nodeContext) {
      flowIndent = parentIndent;
    } else {
      flowIndent = parentIndent + 1;
    }
    blockIndent = state.position - state.lineStart;
    if (indentStatus === 1) {
      if (allowBlockCollections && (readBlockSequence(state, blockIndent) || readBlockMapping(state, blockIndent, flowIndent)) || readFlowCollection(state, flowIndent)) {
        hasContent = true;
      } else {
        if (allowBlockScalars && readBlockScalar(state, flowIndent) || readSingleQuotedScalar(state, flowIndent) || readDoubleQuotedScalar(state, flowIndent)) {
          hasContent = true;
        } else if (readAlias(state)) {
          hasContent = true;
          if (state.tag !== null || state.anchor !== null) {
            throwError(state, "alias node should not have any properties");
          }
        } else if (readPlainScalar(state, flowIndent, CONTEXT_FLOW_IN === nodeContext)) {
          hasContent = true;
          if (state.tag === null) {
            state.tag = "?";
          }
        }
        if (state.anchor !== null) {
          state.anchorMap[state.anchor] = state.result;
        }
      }
    } else if (indentStatus === 0) {
      hasContent = allowBlockCollections && readBlockSequence(state, blockIndent);
    }
  }
  if (state.tag === null) {
    if (state.anchor !== null) {
      state.anchorMap[state.anchor] = state.result;
    }
  } else if (state.tag === "?") {
    if (state.result !== null && state.kind !== "scalar") {
      throwError(state, 'unacceptable node kind for !<?> tag; it should be "scalar", not "' + state.kind + '"');
    }
    for (typeIndex = 0, typeQuantity = state.implicitTypes.length; typeIndex < typeQuantity; typeIndex += 1) {
      type2 = state.implicitTypes[typeIndex];
      if (type2.resolve(state.result)) {
        state.result = type2.construct(state.result);
        state.tag = type2.tag;
        if (state.anchor !== null) {
          state.anchorMap[state.anchor] = state.result;
        }
        break;
      }
    }
  } else if (state.tag !== "!") {
    if (_hasOwnProperty$1.call(state.typeMap[state.kind || "fallback"], state.tag)) {
      type2 = state.typeMap[state.kind || "fallback"][state.tag];
    } else {
      type2 = null;
      typeList = state.typeMap.multi[state.kind || "fallback"];
      for (typeIndex = 0, typeQuantity = typeList.length; typeIndex < typeQuantity; typeIndex += 1) {
        if (state.tag.slice(0, typeList[typeIndex].tag.length) === typeList[typeIndex].tag) {
          type2 = typeList[typeIndex];
          break;
        }
      }
    }
    if (!type2) {
      throwError(state, "unknown tag !<" + state.tag + ">");
    }
    if (state.result !== null && type2.kind !== state.kind) {
      throwError(state, "unacceptable node kind for !<" + state.tag + '> tag; it should be "' + type2.kind + '", not "' + state.kind + '"');
    }
    if (!type2.resolve(state.result, state.tag)) {
      throwError(state, "cannot resolve a node with !<" + state.tag + "> explicit tag");
    } else {
      state.result = type2.construct(state.result, state.tag);
      if (state.anchor !== null) {
        state.anchorMap[state.anchor] = state.result;
      }
    }
  }
  if (state.listener !== null) {
    state.listener("close", state);
  }
  return state.tag !== null || state.anchor !== null || hasContent;
}
function readDocument(state) {
  var documentStart = state.position, _position, directiveName, directiveArgs, hasDirectives = false, ch;
  state.version = null;
  state.checkLineBreaks = state.legacy;
  state.tagMap = /* @__PURE__ */ Object.create(null);
  state.anchorMap = /* @__PURE__ */ Object.create(null);
  while ((ch = state.input.charCodeAt(state.position)) !== 0) {
    skipSeparationSpace(state, true, -1);
    ch = state.input.charCodeAt(state.position);
    if (state.lineIndent > 0 || ch !== 37) {
      break;
    }
    hasDirectives = true;
    ch = state.input.charCodeAt(++state.position);
    _position = state.position;
    while (ch !== 0 && !is_WS_OR_EOL(ch)) {
      ch = state.input.charCodeAt(++state.position);
    }
    directiveName = state.input.slice(_position, state.position);
    directiveArgs = [];
    if (directiveName.length < 1) {
      throwError(state, "directive name must not be less than one character in length");
    }
    while (ch !== 0) {
      while (is_WHITE_SPACE(ch)) {
        ch = state.input.charCodeAt(++state.position);
      }
      if (ch === 35) {
        do {
          ch = state.input.charCodeAt(++state.position);
        } while (ch !== 0 && !is_EOL(ch));
        break;
      }
      if (is_EOL(ch))
        break;
      _position = state.position;
      while (ch !== 0 && !is_WS_OR_EOL(ch)) {
        ch = state.input.charCodeAt(++state.position);
      }
      directiveArgs.push(state.input.slice(_position, state.position));
    }
    if (ch !== 0)
      readLineBreak(state);
    if (_hasOwnProperty$1.call(directiveHandlers, directiveName)) {
      directiveHandlers[directiveName](state, directiveName, directiveArgs);
    } else {
      throwWarning(state, 'unknown document directive "' + directiveName + '"');
    }
  }
  skipSeparationSpace(state, true, -1);
  if (state.lineIndent === 0 && state.input.charCodeAt(state.position) === 45 && state.input.charCodeAt(state.position + 1) === 45 && state.input.charCodeAt(state.position + 2) === 45) {
    state.position += 3;
    skipSeparationSpace(state, true, -1);
  } else if (hasDirectives) {
    throwError(state, "directives end mark is expected");
  }
  composeNode(state, state.lineIndent - 1, CONTEXT_BLOCK_OUT, false, true);
  skipSeparationSpace(state, true, -1);
  if (state.checkLineBreaks && PATTERN_NON_ASCII_LINE_BREAKS.test(state.input.slice(documentStart, state.position))) {
    throwWarning(state, "non-ASCII line breaks are interpreted as content");
  }
  state.documents.push(state.result);
  if (state.position === state.lineStart && testDocumentSeparator(state)) {
    if (state.input.charCodeAt(state.position) === 46) {
      state.position += 3;
      skipSeparationSpace(state, true, -1);
    }
    return;
  }
  if (state.position < state.length - 1) {
    throwError(state, "end of the stream or a document separator is expected");
  } else {
    return;
  }
}
function loadDocuments(input, options) {
  input = String(input);
  options = options || {};
  if (input.length !== 0) {
    if (input.charCodeAt(input.length - 1) !== 10 && input.charCodeAt(input.length - 1) !== 13) {
      input += "\n";
    }
    if (input.charCodeAt(0) === 65279) {
      input = input.slice(1);
    }
  }
  var state = new State$1(input, options);
  var nullpos = input.indexOf("\0");
  if (nullpos !== -1) {
    state.position = nullpos;
    throwError(state, "null byte is not allowed in input");
  }
  state.input += "\0";
  while (state.input.charCodeAt(state.position) === 32) {
    state.lineIndent += 1;
    state.position += 1;
  }
  while (state.position < state.length - 1) {
    readDocument(state);
  }
  return state.documents;
}
function loadAll$1(input, iterator, options) {
  if (iterator !== null && typeof iterator === "object" && typeof options === "undefined") {
    options = iterator;
    iterator = null;
  }
  var documents = loadDocuments(input, options);
  if (typeof iterator !== "function") {
    return documents;
  }
  for (var index = 0, length = documents.length; index < length; index += 1) {
    iterator(documents[index]);
  }
}
function load$1(input, options) {
  var documents = loadDocuments(input, options);
  if (documents.length === 0) {
    return void 0;
  } else if (documents.length === 1) {
    return documents[0];
  }
  throw new exception("expected a single document in the stream, but found more");
}
var loadAll_1 = loadAll$1;
var load_1 = load$1;
var loader = {
  loadAll: loadAll_1,
  load: load_1
};
var _toString = Object.prototype.toString;
var _hasOwnProperty = Object.prototype.hasOwnProperty;
var CHAR_BOM = 65279;
var CHAR_TAB = 9;
var CHAR_LINE_FEED = 10;
var CHAR_CARRIAGE_RETURN = 13;
var CHAR_SPACE = 32;
var CHAR_EXCLAMATION = 33;
var CHAR_DOUBLE_QUOTE = 34;
var CHAR_SHARP = 35;
var CHAR_PERCENT = 37;
var CHAR_AMPERSAND = 38;
var CHAR_SINGLE_QUOTE = 39;
var CHAR_ASTERISK = 42;
var CHAR_COMMA = 44;
var CHAR_MINUS = 45;
var CHAR_COLON = 58;
var CHAR_EQUALS = 61;
var CHAR_GREATER_THAN = 62;
var CHAR_QUESTION = 63;
var CHAR_COMMERCIAL_AT = 64;
var CHAR_LEFT_SQUARE_BRACKET = 91;
var CHAR_RIGHT_SQUARE_BRACKET = 93;
var CHAR_GRAVE_ACCENT = 96;
var CHAR_LEFT_CURLY_BRACKET = 123;
var CHAR_VERTICAL_LINE = 124;
var CHAR_RIGHT_CURLY_BRACKET = 125;
var ESCAPE_SEQUENCES = {};
ESCAPE_SEQUENCES[0] = "\\0";
ESCAPE_SEQUENCES[7] = "\\a";
ESCAPE_SEQUENCES[8] = "\\b";
ESCAPE_SEQUENCES[9] = "\\t";
ESCAPE_SEQUENCES[10] = "\\n";
ESCAPE_SEQUENCES[11] = "\\v";
ESCAPE_SEQUENCES[12] = "\\f";
ESCAPE_SEQUENCES[13] = "\\r";
ESCAPE_SEQUENCES[27] = "\\e";
ESCAPE_SEQUENCES[34] = '\\"';
ESCAPE_SEQUENCES[92] = "\\\\";
ESCAPE_SEQUENCES[133] = "\\N";
ESCAPE_SEQUENCES[160] = "\\_";
ESCAPE_SEQUENCES[8232] = "\\L";
ESCAPE_SEQUENCES[8233] = "\\P";
var DEPRECATED_BOOLEANS_SYNTAX = [
  "y",
  "Y",
  "yes",
  "Yes",
  "YES",
  "on",
  "On",
  "ON",
  "n",
  "N",
  "no",
  "No",
  "NO",
  "off",
  "Off",
  "OFF"
];
var DEPRECATED_BASE60_SYNTAX = /^[-+]?[0-9_]+(?::[0-9_]+)+(?:\.[0-9_]*)?$/;
function compileStyleMap(schema2, map2) {
  var result, keys, index, length, tag, style, type2;
  if (map2 === null)
    return {};
  result = {};
  keys = Object.keys(map2);
  for (index = 0, length = keys.length; index < length; index += 1) {
    tag = keys[index];
    style = String(map2[tag]);
    if (tag.slice(0, 2) === "!!") {
      tag = "tag:yaml.org,2002:" + tag.slice(2);
    }
    type2 = schema2.compiledTypeMap["fallback"][tag];
    if (type2 && _hasOwnProperty.call(type2.styleAliases, style)) {
      style = type2.styleAliases[style];
    }
    result[tag] = style;
  }
  return result;
}
function encodeHex(character) {
  var string, handle, length;
  string = character.toString(16).toUpperCase();
  if (character <= 255) {
    handle = "x";
    length = 2;
  } else if (character <= 65535) {
    handle = "u";
    length = 4;
  } else if (character <= 4294967295) {
    handle = "U";
    length = 8;
  } else {
    throw new exception("code point within a string may not be greater than 0xFFFFFFFF");
  }
  return "\\" + handle + common.repeat("0", length - string.length) + string;
}
var QUOTING_TYPE_SINGLE = 1;
var QUOTING_TYPE_DOUBLE = 2;
function State(options) {
  this.schema = options["schema"] || _default;
  this.indent = Math.max(1, options["indent"] || 2);
  this.noArrayIndent = options["noArrayIndent"] || false;
  this.skipInvalid = options["skipInvalid"] || false;
  this.flowLevel = common.isNothing(options["flowLevel"]) ? -1 : options["flowLevel"];
  this.styleMap = compileStyleMap(this.schema, options["styles"] || null);
  this.sortKeys = options["sortKeys"] || false;
  this.lineWidth = options["lineWidth"] || 80;
  this.noRefs = options["noRefs"] || false;
  this.noCompatMode = options["noCompatMode"] || false;
  this.condenseFlow = options["condenseFlow"] || false;
  this.quotingType = options["quotingType"] === '"' ? QUOTING_TYPE_DOUBLE : QUOTING_TYPE_SINGLE;
  this.forceQuotes = options["forceQuotes"] || false;
  this.replacer = typeof options["replacer"] === "function" ? options["replacer"] : null;
  this.implicitTypes = this.schema.compiledImplicit;
  this.explicitTypes = this.schema.compiledExplicit;
  this.tag = null;
  this.result = "";
  this.duplicates = [];
  this.usedDuplicates = null;
}
function indentString(string, spaces) {
  var ind = common.repeat(" ", spaces), position = 0, next = -1, result = "", line, length = string.length;
  while (position < length) {
    next = string.indexOf("\n", position);
    if (next === -1) {
      line = string.slice(position);
      position = length;
    } else {
      line = string.slice(position, next + 1);
      position = next + 1;
    }
    if (line.length && line !== "\n")
      result += ind;
    result += line;
  }
  return result;
}
function generateNextLine(state, level) {
  return "\n" + common.repeat(" ", state.indent * level);
}
function testImplicitResolving(state, str2) {
  var index, length, type2;
  for (index = 0, length = state.implicitTypes.length; index < length; index += 1) {
    type2 = state.implicitTypes[index];
    if (type2.resolve(str2)) {
      return true;
    }
  }
  return false;
}
function isWhitespace(c) {
  return c === CHAR_SPACE || c === CHAR_TAB;
}
function isPrintable(c) {
  return 32 <= c && c <= 126 || 161 <= c && c <= 55295 && c !== 8232 && c !== 8233 || 57344 <= c && c <= 65533 && c !== CHAR_BOM || 65536 <= c && c <= 1114111;
}
function isNsCharOrWhitespace(c) {
  return isPrintable(c) && c !== CHAR_BOM && c !== CHAR_CARRIAGE_RETURN && c !== CHAR_LINE_FEED;
}
function isPlainSafe(c, prev, inblock) {
  var cIsNsCharOrWhitespace = isNsCharOrWhitespace(c);
  var cIsNsChar = cIsNsCharOrWhitespace && !isWhitespace(c);
  return (
    (inblock ? (
      cIsNsCharOrWhitespace
    ) : cIsNsCharOrWhitespace && c !== CHAR_COMMA && c !== CHAR_LEFT_SQUARE_BRACKET && c !== CHAR_RIGHT_SQUARE_BRACKET && c !== CHAR_LEFT_CURLY_BRACKET && c !== CHAR_RIGHT_CURLY_BRACKET) && c !== CHAR_SHARP && !(prev === CHAR_COLON && !cIsNsChar) || isNsCharOrWhitespace(prev) && !isWhitespace(prev) && c === CHAR_SHARP || prev === CHAR_COLON && cIsNsChar
  );
}
function isPlainSafeFirst(c) {
  return isPrintable(c) && c !== CHAR_BOM && !isWhitespace(c) && c !== CHAR_MINUS && c !== CHAR_QUESTION && c !== CHAR_COLON && c !== CHAR_COMMA && c !== CHAR_LEFT_SQUARE_BRACKET && c !== CHAR_RIGHT_SQUARE_BRACKET && c !== CHAR_LEFT_CURLY_BRACKET && c !== CHAR_RIGHT_CURLY_BRACKET && c !== CHAR_SHARP && c !== CHAR_AMPERSAND && c !== CHAR_ASTERISK && c !== CHAR_EXCLAMATION && c !== CHAR_VERTICAL_LINE && c !== CHAR_EQUALS && c !== CHAR_GREATER_THAN && c !== CHAR_SINGLE_QUOTE && c !== CHAR_DOUBLE_QUOTE && c !== CHAR_PERCENT && c !== CHAR_COMMERCIAL_AT && c !== CHAR_GRAVE_ACCENT;
}
function isPlainSafeLast(c) {
  return !isWhitespace(c) && c !== CHAR_COLON;
}
function codePointAt(string, pos) {
  var first = string.charCodeAt(pos), second;
  if (first >= 55296 && first <= 56319 && pos + 1 < string.length) {
    second = string.charCodeAt(pos + 1);
    if (second >= 56320 && second <= 57343) {
      return (first - 55296) * 1024 + second - 56320 + 65536;
    }
  }
  return first;
}
function needIndentIndicator(string) {
  var leadingSpaceRe = /^\n* /;
  return leadingSpaceRe.test(string);
}
var STYLE_PLAIN = 1;
var STYLE_SINGLE = 2;
var STYLE_LITERAL = 3;
var STYLE_FOLDED = 4;
var STYLE_DOUBLE = 5;
function chooseScalarStyle(string, singleLineOnly, indentPerLevel, lineWidth, testAmbiguousType, quotingType, forceQuotes, inblock) {
  var i;
  var char = 0;
  var prevChar = null;
  var hasLineBreak = false;
  var hasFoldableLine = false;
  var shouldTrackWidth = lineWidth !== -1;
  var previousLineBreak = -1;
  var plain = isPlainSafeFirst(codePointAt(string, 0)) && isPlainSafeLast(codePointAt(string, string.length - 1));
  if (singleLineOnly || forceQuotes) {
    for (i = 0; i < string.length; char >= 65536 ? i += 2 : i++) {
      char = codePointAt(string, i);
      if (!isPrintable(char)) {
        return STYLE_DOUBLE;
      }
      plain = plain && isPlainSafe(char, prevChar, inblock);
      prevChar = char;
    }
  } else {
    for (i = 0; i < string.length; char >= 65536 ? i += 2 : i++) {
      char = codePointAt(string, i);
      if (char === CHAR_LINE_FEED) {
        hasLineBreak = true;
        if (shouldTrackWidth) {
          hasFoldableLine = hasFoldableLine || i - previousLineBreak - 1 > lineWidth && string[previousLineBreak + 1] !== " ";
          previousLineBreak = i;
        }
      } else if (!isPrintable(char)) {
        return STYLE_DOUBLE;
      }
      plain = plain && isPlainSafe(char, prevChar, inblock);
      prevChar = char;
    }
    hasFoldableLine = hasFoldableLine || shouldTrackWidth && (i - previousLineBreak - 1 > lineWidth && string[previousLineBreak + 1] !== " ");
  }
  if (!hasLineBreak && !hasFoldableLine) {
    if (plain && !forceQuotes && !testAmbiguousType(string)) {
      return STYLE_PLAIN;
    }
    return quotingType === QUOTING_TYPE_DOUBLE ? STYLE_DOUBLE : STYLE_SINGLE;
  }
  if (indentPerLevel > 9 && needIndentIndicator(string)) {
    return STYLE_DOUBLE;
  }
  if (!forceQuotes) {
    return hasFoldableLine ? STYLE_FOLDED : STYLE_LITERAL;
  }
  return quotingType === QUOTING_TYPE_DOUBLE ? STYLE_DOUBLE : STYLE_SINGLE;
}
function writeScalar(state, string, level, iskey, inblock) {
  state.dump = function() {
    if (string.length === 0) {
      return state.quotingType === QUOTING_TYPE_DOUBLE ? '""' : "''";
    }
    if (!state.noCompatMode) {
      if (DEPRECATED_BOOLEANS_SYNTAX.indexOf(string) !== -1 || DEPRECATED_BASE60_SYNTAX.test(string)) {
        return state.quotingType === QUOTING_TYPE_DOUBLE ? '"' + string + '"' : "'" + string + "'";
      }
    }
    var indent = state.indent * Math.max(1, level);
    var lineWidth = state.lineWidth === -1 ? -1 : Math.max(Math.min(state.lineWidth, 40), state.lineWidth - indent);
    var singleLineOnly = iskey || state.flowLevel > -1 && level >= state.flowLevel;
    function testAmbiguity(string2) {
      return testImplicitResolving(state, string2);
    }
    switch (chooseScalarStyle(
      string,
      singleLineOnly,
      state.indent,
      lineWidth,
      testAmbiguity,
      state.quotingType,
      state.forceQuotes && !iskey,
      inblock
    )) {
      case STYLE_PLAIN:
        return string;
      case STYLE_SINGLE:
        return "'" + string.replace(/'/g, "''") + "'";
      case STYLE_LITERAL:
        return "|" + blockHeader(string, state.indent) + dropEndingNewline(indentString(string, indent));
      case STYLE_FOLDED:
        return ">" + blockHeader(string, state.indent) + dropEndingNewline(indentString(foldString(string, lineWidth), indent));
      case STYLE_DOUBLE:
        return '"' + escapeString(string) + '"';
      default:
        throw new exception("impossible error: invalid scalar style");
    }
  }();
}
function blockHeader(string, indentPerLevel) {
  var indentIndicator = needIndentIndicator(string) ? String(indentPerLevel) : "";
  var clip = string[string.length - 1] === "\n";
  var keep = clip && (string[string.length - 2] === "\n" || string === "\n");
  var chomp = keep ? "+" : clip ? "" : "-";
  return indentIndicator + chomp + "\n";
}
function dropEndingNewline(string) {
  return string[string.length - 1] === "\n" ? string.slice(0, -1) : string;
}
function foldString(string, width) {
  var lineRe = /(\n+)([^\n]*)/g;
  var result = function() {
    var nextLF = string.indexOf("\n");
    nextLF = nextLF !== -1 ? nextLF : string.length;
    lineRe.lastIndex = nextLF;
    return foldLine(string.slice(0, nextLF), width);
  }();
  var prevMoreIndented = string[0] === "\n" || string[0] === " ";
  var moreIndented;
  var match;
  while (match = lineRe.exec(string)) {
    var prefix = match[1], line = match[2];
    moreIndented = line[0] === " ";
    result += prefix + (!prevMoreIndented && !moreIndented && line !== "" ? "\n" : "") + foldLine(line, width);
    prevMoreIndented = moreIndented;
  }
  return result;
}
function foldLine(line, width) {
  if (line === "" || line[0] === " ")
    return line;
  var breakRe = / [^ ]/g;
  var match;
  var start = 0, end, curr = 0, next = 0;
  var result = "";
  while (match = breakRe.exec(line)) {
    next = match.index;
    if (next - start > width) {
      end = curr > start ? curr : next;
      result += "\n" + line.slice(start, end);
      start = end + 1;
    }
    curr = next;
  }
  result += "\n";
  if (line.length - start > width && curr > start) {
    result += line.slice(start, curr) + "\n" + line.slice(curr + 1);
  } else {
    result += line.slice(start);
  }
  return result.slice(1);
}
function escapeString(string) {
  var result = "";
  var char = 0;
  var escapeSeq;
  for (var i = 0; i < string.length; char >= 65536 ? i += 2 : i++) {
    char = codePointAt(string, i);
    escapeSeq = ESCAPE_SEQUENCES[char];
    if (!escapeSeq && isPrintable(char)) {
      result += string[i];
      if (char >= 65536)
        result += string[i + 1];
    } else {
      result += escapeSeq || encodeHex(char);
    }
  }
  return result;
}
function writeFlowSequence(state, level, object) {
  var _result = "", _tag = state.tag, index, length, value;
  for (index = 0, length = object.length; index < length; index += 1) {
    value = object[index];
    if (state.replacer) {
      value = state.replacer.call(object, String(index), value);
    }
    if (writeNode(state, level, value, false, false) || typeof value === "undefined" && writeNode(state, level, null, false, false)) {
      if (_result !== "")
        _result += "," + (!state.condenseFlow ? " " : "");
      _result += state.dump;
    }
  }
  state.tag = _tag;
  state.dump = "[" + _result + "]";
}
function writeBlockSequence(state, level, object, compact) {
  var _result = "", _tag = state.tag, index, length, value;
  for (index = 0, length = object.length; index < length; index += 1) {
    value = object[index];
    if (state.replacer) {
      value = state.replacer.call(object, String(index), value);
    }
    if (writeNode(state, level + 1, value, true, true, false, true) || typeof value === "undefined" && writeNode(state, level + 1, null, true, true, false, true)) {
      if (!compact || _result !== "") {
        _result += generateNextLine(state, level);
      }
      if (state.dump && CHAR_LINE_FEED === state.dump.charCodeAt(0)) {
        _result += "-";
      } else {
        _result += "- ";
      }
      _result += state.dump;
    }
  }
  state.tag = _tag;
  state.dump = _result || "[]";
}
function writeFlowMapping(state, level, object) {
  var _result = "", _tag = state.tag, objectKeyList = Object.keys(object), index, length, objectKey, objectValue, pairBuffer;
  for (index = 0, length = objectKeyList.length; index < length; index += 1) {
    pairBuffer = "";
    if (_result !== "")
      pairBuffer += ", ";
    if (state.condenseFlow)
      pairBuffer += '"';
    objectKey = objectKeyList[index];
    objectValue = object[objectKey];
    if (state.replacer) {
      objectValue = state.replacer.call(object, objectKey, objectValue);
    }
    if (!writeNode(state, level, objectKey, false, false)) {
      continue;
    }
    if (state.dump.length > 1024)
      pairBuffer += "? ";
    pairBuffer += state.dump + (state.condenseFlow ? '"' : "") + ":" + (state.condenseFlow ? "" : " ");
    if (!writeNode(state, level, objectValue, false, false)) {
      continue;
    }
    pairBuffer += state.dump;
    _result += pairBuffer;
  }
  state.tag = _tag;
  state.dump = "{" + _result + "}";
}
function writeBlockMapping(state, level, object, compact) {
  var _result = "", _tag = state.tag, objectKeyList = Object.keys(object), index, length, objectKey, objectValue, explicitPair, pairBuffer;
  if (state.sortKeys === true) {
    objectKeyList.sort();
  } else if (typeof state.sortKeys === "function") {
    objectKeyList.sort(state.sortKeys);
  } else if (state.sortKeys) {
    throw new exception("sortKeys must be a boolean or a function");
  }
  for (index = 0, length = objectKeyList.length; index < length; index += 1) {
    pairBuffer = "";
    if (!compact || _result !== "") {
      pairBuffer += generateNextLine(state, level);
    }
    objectKey = objectKeyList[index];
    objectValue = object[objectKey];
    if (state.replacer) {
      objectValue = state.replacer.call(object, objectKey, objectValue);
    }
    if (!writeNode(state, level + 1, objectKey, true, true, true)) {
      continue;
    }
    explicitPair = state.tag !== null && state.tag !== "?" || state.dump && state.dump.length > 1024;
    if (explicitPair) {
      if (state.dump && CHAR_LINE_FEED === state.dump.charCodeAt(0)) {
        pairBuffer += "?";
      } else {
        pairBuffer += "? ";
      }
    }
    pairBuffer += state.dump;
    if (explicitPair) {
      pairBuffer += generateNextLine(state, level);
    }
    if (!writeNode(state, level + 1, objectValue, true, explicitPair)) {
      continue;
    }
    if (state.dump && CHAR_LINE_FEED === state.dump.charCodeAt(0)) {
      pairBuffer += ":";
    } else {
      pairBuffer += ": ";
    }
    pairBuffer += state.dump;
    _result += pairBuffer;
  }
  state.tag = _tag;
  state.dump = _result || "{}";
}
function detectType(state, object, explicit) {
  var _result, typeList, index, length, type2, style;
  typeList = explicit ? state.explicitTypes : state.implicitTypes;
  for (index = 0, length = typeList.length; index < length; index += 1) {
    type2 = typeList[index];
    if ((type2.instanceOf || type2.predicate) && (!type2.instanceOf || typeof object === "object" && object instanceof type2.instanceOf) && (!type2.predicate || type2.predicate(object))) {
      if (explicit) {
        if (type2.multi && type2.representName) {
          state.tag = type2.representName(object);
        } else {
          state.tag = type2.tag;
        }
      } else {
        state.tag = "?";
      }
      if (type2.represent) {
        style = state.styleMap[type2.tag] || type2.defaultStyle;
        if (_toString.call(type2.represent) === "[object Function]") {
          _result = type2.represent(object, style);
        } else if (_hasOwnProperty.call(type2.represent, style)) {
          _result = type2.represent[style](object, style);
        } else {
          throw new exception("!<" + type2.tag + '> tag resolver accepts not "' + style + '" style');
        }
        state.dump = _result;
      }
      return true;
    }
  }
  return false;
}
function writeNode(state, level, object, block, compact, iskey, isblockseq) {
  state.tag = null;
  state.dump = object;
  if (!detectType(state, object, false)) {
    detectType(state, object, true);
  }
  var type2 = _toString.call(state.dump);
  var inblock = block;
  var tagStr;
  if (block) {
    block = state.flowLevel < 0 || state.flowLevel > level;
  }
  var objectOrArray = type2 === "[object Object]" || type2 === "[object Array]", duplicateIndex, duplicate;
  if (objectOrArray) {
    duplicateIndex = state.duplicates.indexOf(object);
    duplicate = duplicateIndex !== -1;
  }
  if (state.tag !== null && state.tag !== "?" || duplicate || state.indent !== 2 && level > 0) {
    compact = false;
  }
  if (duplicate && state.usedDuplicates[duplicateIndex]) {
    state.dump = "*ref_" + duplicateIndex;
  } else {
    if (objectOrArray && duplicate && !state.usedDuplicates[duplicateIndex]) {
      state.usedDuplicates[duplicateIndex] = true;
    }
    if (type2 === "[object Object]") {
      if (block && Object.keys(state.dump).length !== 0) {
        writeBlockMapping(state, level, state.dump, compact);
        if (duplicate) {
          state.dump = "&ref_" + duplicateIndex + state.dump;
        }
      } else {
        writeFlowMapping(state, level, state.dump);
        if (duplicate) {
          state.dump = "&ref_" + duplicateIndex + " " + state.dump;
        }
      }
    } else if (type2 === "[object Array]") {
      if (block && state.dump.length !== 0) {
        if (state.noArrayIndent && !isblockseq && level > 0) {
          writeBlockSequence(state, level - 1, state.dump, compact);
        } else {
          writeBlockSequence(state, level, state.dump, compact);
        }
        if (duplicate) {
          state.dump = "&ref_" + duplicateIndex + state.dump;
        }
      } else {
        writeFlowSequence(state, level, state.dump);
        if (duplicate) {
          state.dump = "&ref_" + duplicateIndex + " " + state.dump;
        }
      }
    } else if (type2 === "[object String]") {
      if (state.tag !== "?") {
        writeScalar(state, state.dump, level, iskey, inblock);
      }
    } else if (type2 === "[object Undefined]") {
      return false;
    } else {
      if (state.skipInvalid)
        return false;
      throw new exception("unacceptable kind of an object to dump " + type2);
    }
    if (state.tag !== null && state.tag !== "?") {
      tagStr = encodeURI(
        state.tag[0] === "!" ? state.tag.slice(1) : state.tag
      ).replace(/!/g, "%21");
      if (state.tag[0] === "!") {
        tagStr = "!" + tagStr;
      } else if (tagStr.slice(0, 18) === "tag:yaml.org,2002:") {
        tagStr = "!!" + tagStr.slice(18);
      } else {
        tagStr = "!<" + tagStr + ">";
      }
      state.dump = tagStr + " " + state.dump;
    }
  }
  return true;
}
function getDuplicateReferences(object, state) {
  var objects = [], duplicatesIndexes = [], index, length;
  inspectNode(object, objects, duplicatesIndexes);
  for (index = 0, length = duplicatesIndexes.length; index < length; index += 1) {
    state.duplicates.push(objects[duplicatesIndexes[index]]);
  }
  state.usedDuplicates = new Array(length);
}
function inspectNode(object, objects, duplicatesIndexes) {
  var objectKeyList, index, length;
  if (object !== null && typeof object === "object") {
    index = objects.indexOf(object);
    if (index !== -1) {
      if (duplicatesIndexes.indexOf(index) === -1) {
        duplicatesIndexes.push(index);
      }
    } else {
      objects.push(object);
      if (Array.isArray(object)) {
        for (index = 0, length = object.length; index < length; index += 1) {
          inspectNode(object[index], objects, duplicatesIndexes);
        }
      } else {
        objectKeyList = Object.keys(object);
        for (index = 0, length = objectKeyList.length; index < length; index += 1) {
          inspectNode(object[objectKeyList[index]], objects, duplicatesIndexes);
        }
      }
    }
  }
}
function dump$1(input, options) {
  options = options || {};
  var state = new State(options);
  if (!state.noRefs)
    getDuplicateReferences(input, state);
  var value = input;
  if (state.replacer) {
    value = state.replacer.call({ "": value }, "", value);
  }
  if (writeNode(state, 0, value, true, true))
    return state.dump + "\n";
  return "";
}
var dump_1 = dump$1;
var dumper = {
  dump: dump_1
};
function renamed(from, to) {
  return function() {
    throw new Error("Function yaml." + from + " is removed in js-yaml 4. Use yaml." + to + " instead, which is now safe by default.");
  };
}
var Type = type;
var Schema = schema;
var FAILSAFE_SCHEMA = failsafe;
var JSON_SCHEMA = json;
var CORE_SCHEMA = core;
var DEFAULT_SCHEMA = _default;
var load = loader.load;
var loadAll = loader.loadAll;
var dump = dumper.dump;
var YAMLException = exception;
var types = {
  binary,
  float,
  map,
  null: _null,
  pairs,
  set,
  timestamp,
  bool,
  int,
  merge,
  omap,
  seq,
  str
};
var safeLoad = renamed("safeLoad", "load");
var safeLoadAll = renamed("safeLoadAll", "loadAll");
var safeDump = renamed("safeDump", "dump");
var jsYaml = {
  Type,
  Schema,
  FAILSAFE_SCHEMA,
  JSON_SCHEMA,
  CORE_SCHEMA,
  DEFAULT_SCHEMA,
  load,
  loadAll,
  dump,
  YAMLException,
  types,
  safeLoad,
  safeLoadAll,
  safeDump
};
var js_yaml_default = jsYaml;
return jsYaml;
})();
// ============================================================
// proxy-sub Worker
// 从 free9999/ipupdate（bannedbook/fanqiang 的 ChromeGo 节点池更新仓库）
// 抓取各槽位配置文件，解析为统一节点模型，输出：
//   /            Base64 分享链接订阅
//   /raw         明文分享链接
//   /clash.yaml  Clash / Mihomo YAML 配置
//   /debug       每源状态（需 ?token= 与 env.DEBUG_TOKEN 一致；未设置则禁用）
//   /update      手动刷新（同上需 token）
// 可选 env：SUB_KV（KV 绑定）、DEBUG_TOKEN、SUB_TOKEN（订阅访问口令，?token=）
// 部署：模块化 Worker（export default），Cron 触发 scheduled 刷新。
// ============================================================

// ---------- 源列表 ----------
// path 为 ipupdate 仓库内相对路径；主源 GitLab raw，失败时自动切镜像。
// kind 决定解析器；slot 仅用于命名与 debug。
const GITLAB_RAW = "https://gitlab.com/free9999/ipupdate/-/raw/master/";
const MIRROR_RAW = "https://www.67867867.xyz/Alvin9999/PAC/refs/heads/master/";

// 上游源列表：free9999/ipupdate 全部节点配置槽位（共 107 个，2026-12-21 枚举）
// 主源 GitLab raw，失败自动切 67867867.xyz 镜像。warp 空模板与 ini 小众格式未纳入。
const SOURCES = [
 {
  "id": "backup-ip-clash-meta2-1",
  "path": "backup/img/1/2/ip/clash.meta2/1/config.yaml"
 },
 {
  "id": "backup-ip-clash-meta2-2",
  "path": "backup/img/1/2/ip/clash.meta2/2/config.yaml"
 },
 {
  "id": "backup-ip-clash-meta2-3",
  "path": "backup/img/1/2/ip/clash.meta2/3/config.yaml"
 },
 {
  "id": "backup-ip-clash-meta2-4",
  "path": "backup/img/1/2/ip/clash.meta2/4/config.yaml"
 },
 {
  "id": "backup-ip-clash-meta2-5",
  "path": "backup/img/1/2/ip/clash.meta2/5/config.yaml"
 },
 {
  "id": "backup-ip-clash-meta2-6",
  "path": "backup/img/1/2/ip/clash.meta2/6/config.yaml"
 },
 {
  "id": "backup-ip-hysteria-1",
  "path": "backup/img/1/2/ip/hysteria/1/config.json"
 },
 {
  "id": "backup-ip-hysteria-2",
  "path": "backup/img/1/2/ip/hysteria/2/config.json"
 },
 {
  "id": "backup-ip-hysteria-3",
  "path": "backup/img/1/2/ip/hysteria/3/config.json"
 },
 {
  "id": "backup-ip-hysteria-4",
  "path": "backup/img/1/2/ip/hysteria/4/config.json"
 },
 {
  "id": "backup-ip-hysteria2-1",
  "path": "backup/img/1/2/ip/hysteria2/1/config.json"
 },
 {
  "id": "backup-ip-hysteria2-2",
  "path": "backup/img/1/2/ip/hysteria2/2/config.json"
 },
 {
  "id": "backup-ip-hysteria2-3",
  "path": "backup/img/1/2/ip/hysteria2/3/config.json"
 },
 {
  "id": "backup-ip-hysteria2-4",
  "path": "backup/img/1/2/ip/hysteria2/4/config.json"
 },
 {
  "id": "backup-ip-juicity-1",
  "path": "backup/img/1/2/ip/juicity/1/config.json"
 },
 {
  "id": "backup-ip-juicity-2",
  "path": "backup/img/1/2/ip/juicity/2/config.json"
 },
 {
  "id": "backup-ip-mieru-1",
  "path": "backup/img/1/2/ip/mieru/1/config.json"
 },
 {
  "id": "backup-ip-mieru-2",
  "path": "backup/img/1/2/ip/mieru/2/config.json"
 },
 {
  "id": "backup-ip-naiveproxy-1",
  "path": "backup/img/1/2/ip/naiveproxy/1/config.json"
 },
 {
  "id": "backup-ip-naiveproxy-2",
  "path": "backup/img/1/2/ip/naiveproxy/2/config.json"
 },
 {
  "id": "backup-ip-quick-1",
  "path": "backup/img/1/2/ip/quick/1/config.yaml"
 },
 {
  "id": "backup-ip-quick-2",
  "path": "backup/img/1/2/ip/quick/2/config.yaml"
 },
 {
  "id": "backup-ip-quick-3",
  "path": "backup/img/1/2/ip/quick/3/config.yaml"
 },
 {
  "id": "backup-ip-quick-4",
  "path": "backup/img/1/2/ip/quick/4/config.yaml"
 },
 {
  "id": "backup-ip-shadowquic-1",
  "path": "backup/img/1/2/ip/shadowquic/1/client.yaml"
 },
 {
  "id": "backup-ip-shadowquic-2",
  "path": "backup/img/1/2/ip/shadowquic/2/client.yaml"
 },
 {
  "id": "backup-ip-singbox",
  "path": "backup/img/1/2/ip/singbox/config.json"
 },
 {
  "id": "backup-ip-singbox-1",
  "path": "backup/img/1/2/ip/singbox/1/config.json"
 },
 {
  "id": "backup-ip-singbox-2",
  "path": "backup/img/1/2/ip/singbox/2/config.json"
 },
 {
  "id": "backup-ip-xray-1",
  "path": "backup/img/1/2/ip/xray/1/config.json"
 },
 {
  "id": "backup-ip-xray-2",
  "path": "backup/img/1/2/ip/xray/2/config.json"
 },
 {
  "id": "backup-ip-xray-3",
  "path": "backup/img/1/2/ip/xray/3/config.json"
 },
 {
  "id": "backup-ip-xray-4",
  "path": "backup/img/1/2/ip/xray/4/config.json"
 },
 {
  "id": "backup-ipp-clash-meta2-1",
  "path": "backup/img/1/2/ipp/clash.meta2/1/config.yaml"
 },
 {
  "id": "backup-ipp-clash-meta2-2",
  "path": "backup/img/1/2/ipp/clash.meta2/2/config.yaml"
 },
 {
  "id": "backup-ipp-clash-meta2-3",
  "path": "backup/img/1/2/ipp/clash.meta2/3/config.yaml"
 },
 {
  "id": "backup-ipp-clash-meta2-4",
  "path": "backup/img/1/2/ipp/clash.meta2/4/config.yaml"
 },
 {
  "id": "backup-ipp-clash-meta2-5",
  "path": "backup/img/1/2/ipp/clash.meta2/5/config.yaml"
 },
 {
  "id": "backup-ipp-clash-meta2-6",
  "path": "backup/img/1/2/ipp/clash.meta2/6/config.yaml"
 },
 {
  "id": "backup-ipp-hysteria-1",
  "path": "backup/img/1/2/ipp/hysteria/1/config.json"
 },
 {
  "id": "backup-ipp-hysteria-2",
  "path": "backup/img/1/2/ipp/hysteria/2/config.json"
 },
 {
  "id": "backup-ipp-hysteria-3",
  "path": "backup/img/1/2/ipp/hysteria/3/config.json"
 },
 {
  "id": "backup-ipp-hysteria-4",
  "path": "backup/img/1/2/ipp/hysteria/4/config.json"
 },
 {
  "id": "backup-ipp-hysteria2-1",
  "path": "backup/img/1/2/ipp/hysteria2/1/config.json"
 },
 {
  "id": "backup-ipp-hysteria2-2",
  "path": "backup/img/1/2/ipp/hysteria2/2/config.json"
 },
 {
  "id": "backup-ipp-hysteria2-3",
  "path": "backup/img/1/2/ipp/hysteria2/3/config.json"
 },
 {
  "id": "backup-ipp-hysteria2-4",
  "path": "backup/img/1/2/ipp/hysteria2/4/config.json"
 },
 {
  "id": "backup-ipp-juicity-1",
  "path": "backup/img/1/2/ipp/juicity/1/config.json"
 },
 {
  "id": "backup-ipp-juicity-2",
  "path": "backup/img/1/2/ipp/juicity/2/config.json"
 },
 {
  "id": "backup-ipp-mieru-1",
  "path": "backup/img/1/2/ipp/mieru/1/config.json"
 },
 {
  "id": "backup-ipp-mieru-2",
  "path": "backup/img/1/2/ipp/mieru/2/config.json"
 },
 {
  "id": "backup-ipp-naiveproxy-1",
  "path": "backup/img/1/2/ipp/naiveproxy/1/config.json"
 },
 {
  "id": "backup-ipp-naiveproxy-2",
  "path": "backup/img/1/2/ipp/naiveproxy/2/config.json"
 },
 {
  "id": "backup-ipp-quick-1",
  "path": "backup/img/1/2/ipp/quick/1/config.yaml"
 },
 {
  "id": "backup-ipp-quick-2",
  "path": "backup/img/1/2/ipp/quick/2/config.yaml"
 },
 {
  "id": "backup-ipp-quick-3",
  "path": "backup/img/1/2/ipp/quick/3/config.yaml"
 },
 {
  "id": "backup-ipp-quick-4",
  "path": "backup/img/1/2/ipp/quick/4/config.yaml"
 },
 {
  "id": "backup-ipp-shadowquic-1",
  "path": "backup/img/1/2/ipp/shadowquic/1/client.yaml"
 },
 {
  "id": "backup-ipp-shadowquic-2",
  "path": "backup/img/1/2/ipp/shadowquic/2/client.yaml"
 },
 {
  "id": "backup-ipp-singbox-1",
  "path": "backup/img/1/2/ipp/singbox/1/config.json"
 },
 {
  "id": "backup-ipp-singbox-2",
  "path": "backup/img/1/2/ipp/singbox/2/config.json"
 },
 {
  "id": "backup-ipp-xray-1",
  "path": "backup/img/1/2/ipp/xray/1/config.json"
 },
 {
  "id": "backup-ipp-xray-2",
  "path": "backup/img/1/2/ipp/xray/2/config.json"
 },
 {
  "id": "backup-ipp-xray-3",
  "path": "backup/img/1/2/ipp/xray/3/config.json"
 },
 {
  "id": "backup-ipp-xray-4",
  "path": "backup/img/1/2/ipp/xray/4/config.json"
 },
 {
  "id": "clash",
  "path": "clash/config.yaml"
 },
 {
  "id": "clash-2",
  "path": "clash/2/config.yaml"
 },
 {
  "id": "clash-3",
  "path": "clash/3/config.yaml"
 },
 {
  "id": "clash-meta",
  "path": "clash.meta/config.yaml"
 },
 {
  "id": "clash-meta-2",
  "path": "clash.meta/2/config.yaml"
 },
 {
  "id": "clash-meta-3",
  "path": "clash.meta/3/config.yaml"
 },
 {
  "id": "clash-meta2",
  "path": "clash.meta2/config.yaml"
 },
 {
  "id": "clash-meta2-2",
  "path": "clash.meta2/2/config.yaml"
 },
 {
  "id": "clash-meta2-3",
  "path": "clash.meta2/3/config.yaml"
 },
 {
  "id": "metawj",
  "path": "metawj/config.yaml"
 },
 {
  "id": "metawj-2",
  "path": "metawj/2/config.yaml"
 },
 {
  "id": "metawj-3",
  "path": "metawj/3/config.yaml"
 },
 {
  "id": "quick",
  "path": "quick/config.yaml"
 },
 {
  "id": "quick-3",
  "path": "quick/3/config.yaml"
 },
 {
  "id": "hysteria",
  "path": "hysteria/config.json"
 },
 {
  "id": "hysteria-2",
  "path": "hysteria/2/config.json"
 },
 {
  "id": "hysteria2",
  "path": "hysteria2/config.json"
 },
 {
  "id": "hysteria2-2",
  "path": "hysteria2/2/config.json"
 },
 {
  "id": "singbox",
  "path": "singbox/config.json"
 },
 {
  "id": "xray",
  "path": "xray/config.json"
 },
 {
  "id": "xray-2",
  "path": "xray/2/config.json"
 },
 {
  "id": "juicity-1",
  "path": "juicity/1/config.json"
 },
 {
  "id": "mieru-1",
  "path": "mieru/1/config.json"
 },
 {
  "id": "naiveproxy",
  "path": "naiveproxy/config.json"
 },
 {
  "id": "trojan",
  "path": "trojan/config.json"
 },
 {
  "id": "trojan-go",
  "path": "trojan-go/config.json"
 },
 {
  "id": "v2rayn",
  "path": "v2rayN/config.json"
 },
 {
  "id": "v2rayn-2",
  "path": "v2rayN/2/config.json"
 },
 {
  "id": "v2rayn-b",
  "path": "v2rayN/guiNConfig.json"
 },
 {
  "id": "v2rayn-2-b",
  "path": "v2rayN/2/guiNConfig.json"
 },
 {
  "id": "v2rayn-3",
  "path": "v2rayN/3/guiNConfig.json"
 },
 {
  "id": "v2rayn-4",
  "path": "v2rayN/4/guiNConfig.json"
 },
 {
  "id": "v2rayn-5",
  "path": "v2rayN/5/guiNConfig.json"
 },
 {
  "id": "v2rayn-6",
  "path": "v2rayN/6/guiNConfig.json"
 },
 {
  "id": "v2rayn-7",
  "path": "v2rayN/7/guiNConfig.json"
 },
 {
  "id": "v2rayn-8",
  "path": "v2rayN/8/guiNConfig.json"
 },
 {
  "id": "ssrot",
  "path": "SSROT/config.json"
 },
 {
  "id": "ss",
  "path": "SS/ssconfig.txt"
 },
 {
  "id": "ss-kcptun",
  "path": "SS-Kcptun/ssconfig.txt"
 },
 {
  "id": "ss-v2ray",
  "path": "SS-v2ray/ssconfig.txt"
 },
 {
  "id": "ssr",
  "path": "ssr/ssconfig.txt"
 },
 {
  "id": "ssr-wj",
  "path": "ssr-wj/ssconfig.txt"
 }
];

const FETCH_TIMEOUT_MS = 10000;
const CONCURRENCY = 3;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 缓存超过 6 小时，请求时后台刷新
const BATCH_SIZE = 25; // 单次刷新抓的源数；107 源分 5 批轮转，含镜像兜底也不超免费版 50 子请求

// ---------- 工具 ----------
const isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v) => (v === undefined || v === null ? "" : String(v).trim());
const num = (v) => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  const m = str(v).replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : 0;
};
const bool = (v) => v === true || v === 1 || v === "1" || v === "true";
const arr = (v) => (Array.isArray(v) ? v : v === undefined || v === null || v === "" ? [] : [v]);

function b64encode(s) {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}
function b64urlEncode(s) {
  return b64encode(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64decodeLoose(s) {
  let t = s.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  while (t.length % 4) t += "=";
  const bin = atob(t);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
function isBase64Like(s) {
  const t = s.replace(/\s+/g, "");
  return t.length >= 16 && /^[A-Za-z0-9+/=_-]+$/.test(t) && !t.includes("://");
}

// host:port / [ipv6]:port / host:port,port2 / host:20000-30000 解析
function splitHostPort(s) {
  s = str(s);
  if (!s) return { server: "", port: 0, ports: "" };
  let ports = "";
  const comma = s.indexOf(",");
  if (comma >= 0) {
    ports = s.slice(comma + 1).trim();
    s = s.slice(0, comma).trim();
  }
  if (s.startsWith("[")) {
    const end = s.indexOf("]");
    if (end > 0) {
      const server = s.slice(1, end);
      const rest = s.slice(end + 1);
      const port = rest.startsWith(":") ? parseInt(rest.slice(1), 10) || 0 : 0;
      return { server, port, ports };
    }
  }
  const idx = s.lastIndexOf(":");
  if (idx > 0) {
    const tail = s.slice(idx + 1);
    if (/^\d+$/.test(tail)) return { server: s.slice(0, idx), port: parseInt(tail, 10), ports };
    if (/^\d+-\d+$/.test(tail)) return { server: s.slice(0, idx), port: 0, ports: ports ? `${tail},${ports}` : tail };
    // 多个冒号且尾部非端口：裸 IPv6，无端口
    if ((s.match(/:/g) || []).length >= 2) return { server: s, port: 0, ports };
  }
  return { server: s, port: 0, ports };
}
const hostForUri = (server) => (server.includes(":") && !server.startsWith("[") ? `[${server}]` : server);

const BAD_SERVERS = new Set(["", "127.0.0.1", "0.0.0.0", "::1", "localhost", "example.com", "example.org"]);
function validServer(server) {
  if (!server || BAD_SERVERS.has(server.toLowerCase())) return false;
  if (/[\s<>"'`,;|\\]/.test(server)) return false;
  if (/^\d+$/.test(server)) return false; // 纯数字不是主机名（字段类型异常时常见）
  if (!server.includes(".") && !server.includes(":")) return false; // 域名或 IPv6
  return true;
}
function validPort(port, ports) {
  if (port >= 1 && port <= 65535) return true;
  // 只有端口跳跃范围时，取第一个端口作为主端口
  return !!ports;
}
function firstPort(ports) {
  const m = str(ports).match(/\d+/);
  return m ? parseInt(m[0], 10) : 0;
}

// ---------- 节点模型 ----------
function makeNode(protocol, fields, source) {
  const n = Object.assign(
    {
      protocol, name: "", server: "", port: 0, ports: "",
      uuid: "", password: "", username: "", method: "", alterId: 0, cipher: "",
      flow: "", encryption: "", network: "", security: "", sni: "", host: "",
      path: "", serviceName: "", mode: "", alpn: [], fingerprint: "",
      publicKey: "", shortId: "", spiderX: "", skipCertVerify: false,
      up: 0, down: 0, obfs: "", obfsPassword: "", authStr: "", hyProtocol: "",
      congestionControl: "", udpRelayMode: "", plugin: "", pluginOpts: null,
      initialMtu: 0, zeroRtt: false, overStream: false, allowInsecure: false,
      pinnedCertHash: "", udp: true, source: source ? source.id : "",
      clashRaw: null,
    },
    fields
  );
  n.server = str(n.server).replace(/^\[|\]$/g, "");
  n.port = parseInt(n.port, 10) || 0;
  if (!n.port && n.ports) n.port = firstPort(n.ports);
  n.alpn = arr(n.alpn).map(str).filter(Boolean);
  return n;
}

// 返回丢弃原因，null 表示可用
function validateNode(n) {
  if (!validServer(n.server)) return "bad-server";
  if (!validPort(n.port, n.ports)) return "bad-port";
  switch (n.protocol) {
    case "vless":
    case "vmess":
      if (!n.uuid) return "missing-uuid";
      break;
    case "trojan":
    case "hysteria2":
    case "anytls":
    case "naive":
      if (!n.password) return "missing-password";
      break;
    case "hysteria":
      if (!n.authStr && !n.password) return "missing-auth";
      break;
    case "ss":
    case "ssr":
      if (!n.method || !n.password) return "missing-method-or-password";
      break;
    case "tuic":
    case "juicity":
      if (!n.uuid || !n.password) return "missing-uuid-or-password";
      break;
    case "shadowquic":
      if (!n.username || !n.password) return "missing-username-or-password";
      break;
    case "mieru":
      if (!n.username || !n.password) return "missing-username-or-password";
      break;
    case "socks5":
    case "http":
      break;
    default:
      return "unsupported-protocol";
  }
  return null;
}

function nodeKey(n) {
  // 语义去重键：不含名称/来源/带宽等不影响连接的字段
  return [
    n.protocol, n.server.toLowerCase(), n.port, n.ports,
    n.uuid, n.password, n.username, n.method, n.authStr,
    n.flow, n.encryption, n.network || "tcp", n.security, n.sni, n.host,
    n.path, n.serviceName, n.mode, n.publicKey, n.shortId,
    n.obfs, n.obfsPassword, n.plugin,
  ].join("|");
}

// ---------- 解析器：Clash / Mihomo proxies ----------
function parseClashProxy(p, source) {
  if (!isObj(p)) return null;
  const type = str(p.type).toLowerCase();
  const base = {
    name: str(p.name), server: str(p.server), port: p.port,
    ports: str(p.ports), udp: p.udp !== false,
    sni: str(p.sni || p.servername), skipCertVerify: bool(p["skip-cert-verify"]),
    alpn: arr(p.alpn), fingerprint: str(p["client-fingerprint"] || p.fingerprint),
    clashRaw: p,
  };
  const ws = isObj(p["ws-opts"]) ? p["ws-opts"] : {};
  const grpc = isObj(p["grpc-opts"]) ? p["grpc-opts"] : {};
  const xhttp = isObj(p["xhttp-opts"]) ? p["xhttp-opts"] : {};
  const reality = isObj(p["reality-opts"]) ? p["reality-opts"] : {};
  const transport = {
    network: str(p.network),
    host: str((isObj(ws.headers) && (ws.headers.Host || ws.headers.host)) || xhttp.host || p.host),
    path: str(ws.path || xhttp.path || p.path),
    serviceName: str(grpc["grpc-service-name"] || p["service-name"]),
    mode: str(xhttp.mode),
  };
  switch (type) {
    case "vless":
      return makeNode("vless", { ...base, ...transport, uuid: str(p.uuid), flow: str(p.flow),
        encryption: str(p.encryption), security: reality["public-key"] ? "reality" : (bool(p.tls) ? "tls" : ""),
        publicKey: str(reality["public-key"]), shortId: str(reality["short-id"]) }, source);
    case "vmess":
      return makeNode("vmess", { ...base, ...transport, uuid: str(p.uuid), alterId: num(p.alterId),
        cipher: str(p.cipher) || "auto", security: bool(p.tls) ? "tls" : "" }, source);
    case "trojan":
      return makeNode("trojan", { ...base, ...transport, password: str(p.password), security: "tls" }, source);
    case "ss":
    case "shadowsocks":
      return makeNode("ss", { ...base, method: str(p.cipher), password: str(p.password),
        plugin: str(p.plugin), pluginOpts: isObj(p["plugin-opts"]) ? p["plugin-opts"] : null }, source);
    case "ssr":
      return makeNode("ssr", { ...base, method: str(p.cipher), password: str(p.password),
        ssrProtocol: str(p.protocol), ssrProtocolParam: str(p["protocol-param"]),
        obfs: str(p.obfs), obfsParam: str(p["obfs-param"]) }, source);
    case "hysteria":
      return makeNode("hysteria", { ...base, authStr: str(p["auth-str"] || p.auth_str || p.auth),
        password: str(p.password), hyProtocol: str(p.protocol), up: num(p.up), down: num(p.down),
        obfs: str(p.obfs) }, source);
    case "hysteria2":
    case "hy2":
      return makeNode("hysteria2", { ...base, password: str(p.password || p.auth), up: num(p.up), down: num(p.down),
        obfs: str(p.obfs), obfsPassword: str(p["obfs-password"] || p.obfs_password) }, source);
    case "tuic":
      return makeNode("tuic", { ...base, uuid: str(p.uuid), password: str(p.password),
        congestionControl: str(p["congestion-controller"] || p.congestion_control),
        udpRelayMode: str(p["udp-relay-mode"] || p.udp_relay_mode),
        allowInsecure: base.skipCertVerify }, source);
    case "anytls":
      return makeNode("anytls", { ...base, password: str(p.password) }, source);
    case "juicity":
      return makeNode("juicity", { ...base, uuid: str(p.uuid), password: str(p.password),
        congestionControl: str(p["congestion-controller"]), allowInsecure: base.skipCertVerify }, source);
    case "shadowquic":
      return makeNode("shadowquic", { ...base, username: str(p.username), password: str(p.password),
        congestionControl: str(p["congestion-controller"]), zeroRtt: bool(p["zero-rtt"]),
        overStream: bool(p["udp-over-stream"]) }, source);
    case "mieru":
      return makeNode("mieru", { ...base, username: str(p.username), password: str(p.password),
        ports: str(p["port-range"] || p.ports), network: str(p.transport).toLowerCase() }, source);
    case "socks5":
      return makeNode("socks5", { ...base, username: str(p.username), password: str(p.password) }, source);
    case "http":
      return makeNode("http", { ...base, username: str(p.username), password: str(p.password),
        security: bool(p.tls) ? "tls" : "" }, source);
    default:
      return null;
  }
}

// ---------- 解析器：sing-box outbounds ----------
function parseSingboxOutbound(o, source) {
  if (!isObj(o)) return null;
  const type = str(o.type).toLowerCase();
  if (["direct", "block", "dns", "selector", "urltest"].includes(type)) return null;
  const tls = isObj(o.tls) ? o.tls : {};
  const reality = isObj(tls.reality) ? tls.reality : {};
  const utls = isObj(tls.utls) ? tls.utls : {};
  const transport = isObj(o.transport) ? o.transport : {};
  const headers = isObj(transport.headers) ? transport.headers : {};
  const serverPorts = arr(o.server_ports).map(str).filter(Boolean).join(",");
  const base = {
    name: str(o.tag), server: str(o.server), port: o.server_port,
    ports: serverPorts, sni: str(tls.server_name),
    skipCertVerify: bool(tls.insecure), alpn: arr(tls.alpn),
    fingerprint: str(utls.fingerprint),
    network: str(transport.type), path: str(transport.path),
    host: str(headers.Host || headers.host || transport.host),
    serviceName: str(transport.service_name), mode: str(transport.mode),
    security: reality.enabled || reality.public_key ? "reality" : (tls.enabled ? "tls" : ""),
    publicKey: str(reality.public_key), shortId: str(reality.short_id),
  };
  switch (type) {
    case "vless":
      return makeNode("vless", { ...base, uuid: str(o.uuid), flow: str(o.flow), encryption: str(o.encryption) }, source);
    case "vmess":
      return makeNode("vmess", { ...base, uuid: str(o.uuid), alterId: num(o.alter_id),
        cipher: str(o.security) || "auto", security: tls.enabled ? "tls" : "" }, source);
    case "trojan":
      return makeNode("trojan", { ...base, password: str(o.password), security: "tls" }, source);
    case "shadowsocks":
      return makeNode("ss", { ...base, method: str(o.method), password: str(o.password),
        plugin: str(o.plugin), pluginOpts: str(o.plugin_opts) ? { _raw: str(o.plugin_opts) } : null }, source);
    case "hysteria": {
      const obfs = isObj(o.obfs) ? str(o.obfs.password || o.obfs.type) : str(o.obfs);
      return makeNode("hysteria", { ...base, authStr: str(o.auth_str || o.password), password: str(o.password),
        up: num(o.up_mbps), down: num(o.down_mbps), obfs }, source);
    }
    case "hysteria2": {
      const obfsObj = isObj(o.obfs) ? o.obfs : {};
      return makeNode("hysteria2", { ...base, password: str(o.password), up: num(o.up_mbps), down: num(o.down_mbps),
        obfs: str(obfsObj.type || (typeof o.obfs === "string" ? o.obfs : "")),
        obfsPassword: str(obfsObj.password) }, source);
    }
    case "tuic":
      return makeNode("tuic", { ...base, uuid: str(o.uuid), password: str(o.password),
        congestionControl: str(o.congestion_control), udpRelayMode: str(o.udp_relay_mode),
        zeroRtt: bool(o.zero_rtt_handshake), allowInsecure: base.skipCertVerify }, source);
    case "anytls":
      return makeNode("anytls", { ...base, password: str(o.password) }, source);
    case "naive":
      return makeNode("naive", { ...base, username: str(o.username), password: str(o.password), security: "tls" }, source);
    case "shadowquic":
      return makeNode("shadowquic", { ...base, username: str(o.username), password: str(o.password),
        congestionControl: str(o.congestion_control), zeroRtt: bool(o.zero_rtt) }, source);
    case "juicity":
      return makeNode("juicity", { ...base, uuid: str(o.uuid), password: str(o.password),
        congestionControl: str(o.congestion_control), allowInsecure: base.skipCertVerify }, source);
    case "socks":
      return makeNode("socks5", { ...base, username: str(o.username), password: str(o.password) }, source);
    case "http":
      return makeNode("http", { ...base, username: str(o.username), password: str(o.password) }, source);
    default:
      return null;
  }
}

// ---------- 解析器：Xray / V2Ray outbounds ----------
function parseXrayOutbound(o, source) {
  if (!isObj(o)) return null;
  const protocol = str(o.protocol).toLowerCase();
  if (["freedom", "blackhole", "dns", "loopback"].includes(protocol)) return null;
  const settings = isObj(o.settings) ? o.settings : {};
  const ss = isObj(o.streamSettings) ? o.streamSettings : {};
  const reality = isObj(ss.realitySettings) ? ss.realitySettings : {};
  const tlsSettings = isObj(ss.tlsSettings) ? ss.tlsSettings : {};
  const ws = isObj(ss.wsSettings) ? ss.wsSettings : {};
  const grpc = isObj(ss.grpcSettings) ? ss.grpcSettings : {};
  const xhttp = isObj(ss.xhttpSettings) ? ss.xhttpSettings : {};
  const httpupgrade = isObj(ss.httpupgradeSettings) ? ss.httpupgradeSettings : {};
  const wsHeaders = isObj(ws.headers) ? ws.headers : {};
  const security = str(ss.security) === "none" ? "" : str(ss.security);
  const common = {
    name: str(o.tag), network: str(ss.network) === "raw" ? "tcp" : str(ss.network),
    security, sni: str(reality.serverName || tlsSettings.serverName),
    fingerprint: str(reality.fingerprint || tlsSettings.fingerprint),
    publicKey: str(reality.publicKey), shortId: str(reality.shortId), spiderX: str(reality.spiderX),
    skipCertVerify: bool(tlsSettings.allowInsecure), alpn: arr(tlsSettings.alpn),
    host: str(wsHeaders.Host || wsHeaders.host || xhttp.host || httpupgrade.host),
    path: str(ws.path || xhttp.path || httpupgrade.path),
    serviceName: str(grpc.serviceName), mode: str(xhttp.mode),
  };
  if (protocol === "vless" || protocol === "vmess") {
    const vnext = arr(settings.vnext)[0] || {};
    const user = arr(vnext.users)[0] || {};
    return makeNode(protocol, { ...common, server: str(vnext.address), port: vnext.port,
      uuid: str(user.id), flow: str(user.flow), encryption: str(user.encryption),
      alterId: num(user.alterId), cipher: str(user.security) || "auto",
      security: protocol === "vmess" ? (security === "tls" ? "tls" : "") : security }, source);
  }
  if (protocol === "trojan") {
    const srv = arr(settings.servers)[0] || {};
    return makeNode("trojan", { ...common, server: str(srv.address), port: srv.port,
      password: str(srv.password), security: "tls" }, source);
  }
  if (protocol === "shadowsocks") {
    const srv = arr(settings.servers)[0] || {};
    return makeNode("ss", { ...common, server: str(srv.address), port: srv.port,
      method: str(srv.method), password: str(srv.password) }, source);
  }
  if (protocol === "socks" || protocol === "http") {
    const srv = arr(settings.servers)[0] || {};
    const user = arr(srv.users)[0] || {};
    return makeNode(protocol === "socks" ? "socks5" : "http",
      { ...common, server: str(srv.address), port: srv.port, username: str(user.user), password: str(user.pass) }, source);
  }
  if (protocol === "hysteria") {
    // Xray 的 hysteria outbound（仅 v2）：settings.address/port，streamSettings.hysteriaSettings
    const hy = isObj(ss.hysteriaSettings) ? ss.hysteriaSettings : {};
    return makeNode("hysteria2", { ...common, server: str(settings.address), port: settings.port,
      password: str(hy.auth), up: num(hy.up), down: num(hy.down) }, source);
  }
  return null;
}

// ---------- 解析器：单节点原生配置 ----------
function parseHysteria2Native(cfg, source) {
  const hp = splitHostPort(cfg.server);
  const tls = isObj(cfg.tls) ? cfg.tls : {};
  const bw = isObj(cfg.bandwidth) ? cfg.bandwidth : {};
  const obfs = isObj(cfg.obfs) ? cfg.obfs : {};
  return makeNode("hysteria2", {
    server: hp.server, port: hp.port || cfg.port, ports: hp.ports, password: str(cfg.auth),
    sni: str(tls.sni), skipCertVerify: bool(tls.insecure), alpn: arr(tls.alpn),
    up: num(bw.up), down: num(bw.down),
    obfs: str(obfs.type), obfsPassword: str(obfs.password),
    pinnedCertHash: str(tls.pinSHA256 || tls.pin_sha256),
  }, source);
}
function parseHysteria1Native(cfg, source) {
  const hp = splitHostPort(cfg.server);
  return makeNode("hysteria", {
    server: hp.server, port: hp.port || cfg.port, ports: hp.ports,
    authStr: str(cfg.auth_str || cfg.auth), sni: str(cfg.server_name || cfg.peer),
    skipCertVerify: bool(cfg.insecure), alpn: arr(cfg.alpn),
    up: num(cfg.up_mbps || cfg.up), down: num(cfg.down_mbps || cfg.down),
    obfs: str(cfg.obfs), hyProtocol: str(cfg.protocol),
  }, source);
}
function parseJuicityNative(cfg, source) {
  const hp = splitHostPort(cfg.server);
  return makeNode("juicity", {
    server: hp.server, port: hp.port, ports: hp.ports,
    uuid: str(cfg.uuid), password: str(cfg.password), sni: str(cfg.sni),
    congestionControl: str(cfg.congestion_control), allowInsecure: bool(cfg.allow_insecure),
    pinnedCertHash: str(cfg.pinned_certchain_sha256),
  }, source);
}
function parseShadowquicNative(cfg, source) {
  const o = isObj(cfg.outbound) ? cfg.outbound : cfg;
  const hp = splitHostPort(o.addr || o.server);
  return makeNode("shadowquic", {
    server: hp.server, port: hp.port, ports: hp.ports,
    username: str(o.username), password: str(o.password),
    sni: str(o["server-name"] || o.server_name || o.sni), alpn: arr(o.alpn),
    initialMtu: num(o["initial-mtu"] || o.initial_mtu),
    congestionControl: str(o["congestion-control"] || o.congestion_control),
    zeroRtt: bool(o["zero-rtt"] ?? o.zero_rtt), overStream: bool(o["over-stream"] ?? o.over_stream),
  }, source);
}
function parseNaiveNative(cfg, source) {
  // naiveproxy 客户端配置：{"listen":..., "proxy":"https://user:pass@host:port"}
  const proxy = str(cfg.proxy);
  try {
    const u = new URL(proxy);
    return makeNode("naive", {
      server: u.hostname, port: parseInt(u.port, 10) || 443,
      username: decodeURIComponent(u.username), password: decodeURIComponent(u.password),
      security: "tls",
    }, source);
  } catch { return null; }
}
function parseMieruNative(cfg, source) {
  const profile = arr(cfg.profiles)[0] || {};
  const server = arr(profile.servers)[0] || {};
  const binding = arr(server.portBindings || profile.portBindings || cfg.portBindings)[0] || {};
  const user = isObj(profile.user) ? profile.user : {};
  return makeNode("mieru", {
    server: str(server.ipAddress || server.domainName || cfg.ipAddress || cfg.domainName),
    port: binding.port, ports: str(binding.portRange),
    username: str(user.name || cfg.username), password: str(user.password || cfg.password),
    network: str(binding.protocol).toLowerCase(),
  }, source);
}
function parseTrojanNative(cfg, source) {
  const ssl = isObj(cfg.ssl) ? cfg.ssl : {};
  const ws = isObj(cfg.websocket) ? cfg.websocket : {};
  return makeNode("trojan", {
    server: str(cfg.remote_addr), port: cfg.remote_port,
    password: str(arr(cfg.password)[0]), security: "tls",
    sni: str(ssl.sni), alpn: arr(ssl.alpn), skipCertVerify: ssl.verify === false,
    network: ws.enabled ? "ws" : "tcp", path: str(ws.path),
  }, source);
}
function parseSsCore(cfg, source) {
  return makeNode("ss", {
    server: str(cfg.server), port: cfg.server_port, method: str(cfg.method),
    password: str(cfg.password), plugin: str(cfg.plugin),
    pluginOpts: str(cfg.plugin_opts) ? { _raw: str(cfg.plugin_opts) } : null,
  }, source);
}
function parseSsrot(cfg, source) {
  // SSR-over-TLS 嵌套格式：server/port 在 client_settings，over_tls_settings 无标准链接等价物，尽力保留为 ssr
  const c = isObj(cfg.client_settings) ? cfg.client_settings : {};
  return makeNode("ssr", {
    server: str(c.server), port: c.server_port, method: str(cfg.method),
    password: str(cfg.password), ssrProtocol: str(cfg.protocol),
    ssrProtocolParam: str(cfg.protocol_param), obfs: str(cfg.obfs), obfsParam: str(cfg.obfs_param),
  }, source);
}
function parseSsGuiConfig(c, source) {
  return makeNode("ss", {
    name: str(c.remarks), server: str(c.server), port: c.server_port,
    method: str(c.method), password: str(c.password), plugin: str(c.plugin),
    pluginOpts: str(c.plugin_opts) ? { _raw: str(c.plugin_opts) } : null,
  }, source);
}
function parseV2rayNGuiItem(v, source) {
  // v2rayN guiNConfig 的 vmess 数组元素（也可能装 vless/trojan，靠 configType 区分）
  const ct = num(v.configType);
  const protocol = ct === 5 ? "vless" : ct === 6 ? "trojan" : ct === 3 ? "ss" : "vmess";
  const security = str(v.streamSecurity);
  return makeNode(protocol, {
    name: str(v.remarks), server: str(v.address), port: v.port,
    uuid: str(v.id), alterId: num(v.alterId), cipher: str(v.security) || "auto",
    method: str(v.security), password: str(v.id),
    flow: str(v.flow), encryption: str(v.encryption),
    network: str(v.network) || "tcp", host: str(v.requestHost), path: str(v.path),
    serviceName: str(v.path), security: security === "reality" ? "reality" : security === "tls" ? "tls" : "",
    sni: str(v.sni), alpn: arr(str(v.alpn).split(",").filter(Boolean)),
    fingerprint: str(v.fingerprint), publicKey: str(v.publicKey), shortId: str(v.shortId),
    spiderX: str(v.spiderX), skipCertVerify: bool(v.allowInsecure),
  }, source);
}
// ---------- 分享链接 -> 节点（用于明文/Base64 订阅源） ----------
const LINK_SCHEMES = ["vless", "vmess", "trojan", "ss", "ssr", "hysteria", "hysteria2", "hy2", "tuic", "juicity", "shadowquic", "sq", "anytls", "naive+https", "mierus", "socks5", "socks"];
function extractLinks(text) {
  const re = new RegExp(`(?:${LINK_SCHEMES.map((s) => s.replace("+", "\\+")).join("|")})://[^\\s"'<>\\]]+`, "gi");
  return (text.match(re) || []).map((l) => l.replace(/[),.;]+$/, ""));
}
function parseShareLink(link, source) {
  try {
    const scheme = link.slice(0, link.indexOf("://")).toLowerCase();
    if (scheme === "vmess") {
      const j = JSON.parse(b64decodeLoose(link.slice(8).split("#")[0]));
      return makeNode("vmess", { name: str(j.ps), server: str(j.add), port: j.port, uuid: str(j.id),
        alterId: num(j.aid), cipher: str(j.scy) || "auto", network: str(j.net) || "tcp",
        host: str(j.host), path: str(j.path), serviceName: str(j.path),
        security: str(j.tls) === "tls" ? "tls" : "", sni: str(j.sni), alpn: arr(str(j.alpn).split(",")),
        fingerprint: str(j.fp) }, source);
    }
    if (scheme === "ssr") {
      const raw = b64decodeLoose(link.slice(6).split("#")[0]);
      const [main, query = ""] = raw.split("/?");
      const parts = main.split(":");
      const q = new URLSearchParams(query);
      return makeNode("ssr", { server: parts[0], port: parts[1], ssrProtocol: parts[2] || "origin",
        method: parts[3], obfs: parts[4] || "plain", password: b64decodeLoose(parts[5] || ""),
        obfsParam: b64decodeLoose(q.get("obfsparam") || ""), ssrProtocolParam: b64decodeLoose(q.get("protoparam") || ""),
        name: b64decodeLoose(q.get("remarks") || "") }, source);
    }
    if (scheme === "naive+https") {
      const u = new URL(link.slice(6));
      return makeNode("naive", { server: u.hostname, port: parseInt(u.port, 10) || 443,
        username: decodeURIComponent(u.username), password: decodeURIComponent(u.password),
        name: decodeURIComponent(u.hash.slice(1)), security: "tls" }, source);
    }
    const u = new URL(link);
    const q = u.searchParams;
    const base = {
      name: decodeURIComponent(u.hash.slice(1)), server: u.hostname,
      port: parseInt(u.port, 10) || 0, sni: str(q.get("sni") || q.get("peer")),
      alpn: arr(str(q.get("alpn")).split(",").filter(Boolean)),
      fingerprint: str(q.get("fp")), skipCertVerify: q.get("insecure") === "1" || q.get("allowInsecure") === "1" || q.get("allow_insecure") === "1",
    };
    const user = decodeURIComponent(u.username || "");
    const pass = decodeURIComponent(u.password || "");
    switch (scheme) {
      case "vless":
        return makeNode("vless", { ...base, uuid: user, encryption: str(q.get("encryption")) || "none",
          flow: str(q.get("flow")), security: str(q.get("security")), network: str(q.get("type")) || "tcp",
          host: str(q.get("host")), path: str(q.get("path")), serviceName: str(q.get("serviceName") || q.get("path")),
          mode: str(q.get("mode")), publicKey: str(q.get("pbk")), shortId: str(q.get("sid")),
          spiderX: str(q.get("spx")) }, source);
      case "trojan":
        return makeNode("trojan", { ...base, password: user, security: "tls",
          network: str(q.get("type")) || "tcp", host: str(q.get("host")), path: str(q.get("path")),
          serviceName: str(q.get("serviceName") || q.get("path")) }, source);
      case "ss": {
        let method = "", password = "";
        if (pass) { method = user; password = pass; }
        else {
          const decoded = b64decodeLoose(user);
          const i = decoded.indexOf(":");
          method = decoded.slice(0, i); password = decoded.slice(i + 1);
        }
        return makeNode("ss", { ...base, method, password, plugin: str(q.get("plugin")) }, source);
      }
      case "hysteria":
        return makeNode("hysteria", { ...base, authStr: str(q.get("auth")), up: num(q.get("upmbps")),
          down: num(q.get("downmbps")), obfs: str(q.get("obfsParam")), hyProtocol: str(q.get("protocol")) }, source);
      case "hysteria2":
      case "hy2":
        return makeNode("hysteria2", { ...base, password: user, ports: str(q.get("mport") || q.get("ports")),
          obfs: str(q.get("obfs")), obfsPassword: str(q.get("obfs-password")),
          up: num(q.get("upmbps") || q.get("up")), down: num(q.get("downmbps") || q.get("down")),
          pinnedCertHash: str(q.get("pinSHA256")) }, source);
      case "tuic":
        return makeNode("tuic", { ...base, uuid: user, password: pass,
          congestionControl: str(q.get("congestion_control")), udpRelayMode: str(q.get("udp_relay_mode")),
          allowInsecure: base.skipCertVerify }, source);
      case "juicity":
        return makeNode("juicity", { ...base, uuid: user, password: pass,
          congestionControl: str(q.get("congestion_control")), allowInsecure: base.skipCertVerify,
          pinnedCertHash: str(q.get("pinned_certchain_sha256")) }, source);
      case "shadowquic":
      case "sq":
        return makeNode("shadowquic", { ...base, username: user, password: pass,
          congestionControl: str(q.get("congestion_control")), initialMtu: num(q.get("initial_mtu")),
          zeroRtt: q.get("zero_rtt") === "1", overStream: q.get("over_stream") === "1" }, source);
      case "anytls":
        return makeNode("anytls", { ...base, password: user }, source);
      case "socks5":
      case "socks":
        return makeNode("socks5", { ...base, username: user, password: pass }, source);
      default:
        return null;
    }
  } catch { return null; }
}

// ---------- 内容分发 ----------
function yamlLoad(text) {
  const lib = typeof js_yaml_default !== "undefined" ? js_yaml_default : null;
  if (!lib) throw new Error("yaml parser unavailable");
  return lib.load(text);
}
function stripJsonComments(text) {
  return text.replace(/\\"|"(?:\\"|[^"])*"|(\/\/.*|\/\*[\s\S]*?\*\/)/g, (m, g) => (g ? "" : m));
}

// 返回 {nodes, dropped:[reason...], format}
function parseContent(text, source) {
  const dropped = [];
  const collect = (list) => {
    const nodes = [];
    for (const n of list) {
      if (!n) { dropped.push("unparsed"); continue; }
      const reason = validateNode(n);
      if (reason) dropped.push(reason);
      else nodes.push(n);
    }
    return nodes;
  };
  const trimmed = text.trim();
  if (!trimmed) return { nodes: [], dropped: ["empty"], format: "empty" };
  if (/^<!doctype html|^<html/i.test(trimmed)) return { nodes: [], dropped: ["html-error-page"], format: "html" };

  // 1) JSON / JSONC
  let obj = null, format = "";
  try { obj = JSON.parse(stripJsonComments(trimmed)); format = "json"; } catch {}
  // 2) YAML（JSON 解析失败时；clash/shadowquic 配置）
  if (!obj && (/\.ya?ml($|\?)/.test(source.path) || /^[\w-]+\s*:/m.test(trimmed))) {
    try { const y = yamlLoad(trimmed); if (isObj(y) || Array.isArray(y)) { obj = y; format = "yaml"; } } catch {}
  }
  if (isObj(obj)) {
    if (Array.isArray(obj.proxies)) return { nodes: collect(obj.proxies.map((p) => parseClashProxy(p, source))), dropped, format: format + ":clash" };
    if (Array.isArray(obj.outbounds)) {
      const isXray = obj.outbounds.some((o) => isObj(o) && o.protocol);
      const list = obj.outbounds.map((o) => (isXray ? parseXrayOutbound(o, source) : parseSingboxOutbound(o, source)));
      return { nodes: collect(list), dropped, format: format + (isXray ? ":xray" : ":singbox") };
    }
    if (obj.server && obj.auth && (obj.tls || obj.bandwidth || obj.quic)) return { nodes: collect([parseHysteria2Native(obj, source)]), dropped, format: "hysteria2-native" };
    if (obj.server && (obj.auth_str || obj.auth) && (obj.up_mbps !== undefined || obj.protocol)) return { nodes: collect([parseHysteria1Native(obj, source)]), dropped, format: "hysteria1-native" };
    if (obj.server && obj.uuid && obj.password) return { nodes: collect([parseJuicityNative(obj, source)]), dropped, format: "juicity-native" };
    if (isObj(obj.outbound) && str(obj.outbound.type).includes("shadowquic")) return { nodes: collect([parseShadowquicNative(obj, source)]), dropped, format: "shadowquic-native" };
    if (obj.proxy && /^https?:\/\//.test(str(obj.proxy))) return { nodes: collect([parseNaiveNative(obj, source)]), dropped, format: "naive-native" };
    if (Array.isArray(obj.profiles) && (obj.ipAddress || obj.domainName)) return { nodes: collect([parseMieruNative(obj, source)]), dropped, format: "mieru-native" };
    if (Array.isArray(obj.profiles)) return { nodes: collect([parseMieruNative(obj, source)]), dropped, format: "mieru-native" };
    if (obj.remote_addr && obj.remote_port) return { nodes: collect([parseTrojanNative(obj, source)]), dropped, format: "trojan-native" };
    if (Array.isArray(obj.configs)) return { nodes: collect(obj.configs.map((c) => parseSsGuiConfig(c, source))), dropped, format: "ss-gui" };
    if (Array.isArray(obj.vmess)) return { nodes: collect(obj.vmess.map((v) => parseV2rayNGuiItem(v, source))), dropped, format: "v2rayn-gui" };
    if (isObj(obj.client_settings) && obj.method) return { nodes: collect([parseSsrot(obj, source)]), dropped, format: "ssrot" };
    if (obj.server && obj.server_port && obj.method) return { nodes: collect([parseSsCore(obj, source)]), dropped, format: "ss-core" };
    if (obj.server && obj.auth) return { nodes: collect([parseHysteria2Native(obj, source)]), dropped, format: "hysteria2-native?" };
  }
  if (Array.isArray(obj)) {
    // 顶层数组：可能是 proxies 或 outbounds 列表
    const list = obj.map((o) => parseClashProxy(o, source) || parseSingboxOutbound(o, source) || parseXrayOutbound(o, source));
    return { nodes: collect(list), dropped, format: format + ":array" };
  }
  // 3) 明文链接 / Markdown 内嵌链接
  let links = extractLinks(trimmed);
  if (links.length) return { nodes: collect(links.map((l) => parseShareLink(l, source))), dropped, format: "links" };
  // 4) Base64 订阅（标准/url-safe/无填充）
  if (isBase64Like(trimmed)) {
    try {
      const decoded = b64decodeLoose(trimmed);
      if (decoded.trim().startsWith("{")) {
        const inner = parseContent(decoded, source);
        if (inner.nodes.length) return { ...inner, format: "base64-" + inner.format };
      }
      links = extractLinks(decoded);
      if (links.length) return { nodes: collect(links.map((l) => parseShareLink(l, source))), dropped, format: "base64-links" };
    } catch {}
  }
  return { nodes: [], dropped: ["unrecognized-format"], format: "unknown" };
}

// ---------- 命名 ----------
function assignNames(nodes) {
  const counters = {};
  const used = new Set();
  for (const n of nodes) {
    counters[n.protocol] = (counters[n.protocol] || 0) + 1;
    let name = `[${n.protocol}] ${n.source || "node"}-${counters[n.protocol]}`;
    if (used.has(name)) name += `-${n.port}`;
    used.add(name);
    n.name = name;
  }
  return nodes;
}

// ---------- 分享链接渲染 ----------
function qs(params) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === "" || v === null || v === undefined || v === 0 || v === false) continue;
    p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}
function renderShareLink(n) {
  const host = hostForUri(n.server);
  const frag = `#${encodeURIComponent(n.name)}`;
  const alpn = n.alpn.join(",");
  switch (n.protocol) {
    case "vless":
      return `vless://${encodeURIComponent(n.uuid)}@${host}:${n.port}` + qs({
        encryption: n.encryption || "none", flow: n.flow, security: n.security || "none",
        sni: n.sni, fp: n.fingerprint, pbk: n.publicKey, sid: n.shortId, spx: n.spiderX,
        type: n.network || "tcp", host: n.host, path: n.path,
        serviceName: n.network === "grpc" ? n.serviceName : "", mode: n.network === "xhttp" ? n.mode : "",
        alpn, allowInsecure: n.skipCertVerify ? 1 : "",
      }) + frag;
    case "vmess": {
      const j = { v: "2", ps: n.name, add: n.server, port: n.port, id: n.uuid, aid: n.alterId || 0,
        scy: n.cipher || "auto", net: n.network || "tcp", type: "none", host: n.host,
        path: n.network === "grpc" ? n.serviceName : (n.path || "/"),
        tls: n.security === "tls" ? "tls" : "", sni: n.sni, alpn, fp: n.fingerprint };
      return `vmess://${b64encode(JSON.stringify(j))}`;
    }
    case "trojan":
      return `trojan://${encodeURIComponent(n.password)}@${host}:${n.port}` + qs({
        security: "tls", sni: n.sni, fp: n.fingerprint, alpn,
        type: n.network || "tcp", host: n.host, path: n.path,
        serviceName: n.network === "grpc" ? n.serviceName : "",
        allowInsecure: n.skipCertVerify ? 1 : "",
      }) + frag;
    case "ss": {
      const plugin = n.plugin
        ? n.plugin + (n.pluginOpts && n.pluginOpts._raw ? `;${n.pluginOpts._raw}`
          : n.pluginOpts ? ";" + Object.entries(n.pluginOpts).map(([k, v]) => `${k}=${v}`).join(";") : "")
        : "";
      if (n.method.startsWith("2022-")) {
        return `ss://${encodeURIComponent(n.method)}:${encodeURIComponent(n.password)}@${host}:${n.port}` + qs({ plugin }) + frag;
      }
      return `ss://${b64urlEncode(`${n.method}:${n.password}`)}@${host}:${n.port}` + qs({ plugin }) + frag;
    }
    case "ssr": {
      const main = `${n.server}:${n.port}:${n.ssrProtocol || "origin"}:${n.method}:${n.obfs || "plain"}:${b64urlEncode(n.password)}`;
      const params = new URLSearchParams();
      if (n.obfsParam) params.set("obfsparam", b64urlEncode(n.obfsParam));
      if (n.ssrProtocolParam) params.set("protoparam", b64urlEncode(n.ssrProtocolParam));
      if (n.name) params.set("remarks", b64urlEncode(n.name));
      const q = params.toString();
      return `ssr://${b64urlEncode(main + (q ? "/?" + q : ""))}`;
    }
    case "hysteria":
      return `hysteria://${host}:${n.port}` + qs({
        protocol: n.hyProtocol && n.hyProtocol !== "hysteria" ? n.hyProtocol : "",
        auth: n.authStr || n.password, peer: n.sni, insecure: n.skipCertVerify ? 1 : "",
        upmbps: n.up || "", downmbps: n.down || "", alpn, obfsParam: n.obfs,
      }) + frag;
    case "hysteria2":
      return `hy2://${encodeURIComponent(n.password)}@${host}:${n.port}` + qs({
        sni: n.sni, insecure: n.skipCertVerify ? 1 : "", obfs: n.obfs,
        "obfs-password": n.obfsPassword, mport: n.ports, pinSHA256: n.pinnedCertHash,
      }) + frag;
    case "tuic":
      return `tuic://${encodeURIComponent(n.uuid)}:${encodeURIComponent(n.password)}@${host}:${n.port}` + qs({
        congestion_control: n.congestionControl, udp_relay_mode: n.udpRelayMode,
        sni: n.sni, alpn, allow_insecure: n.allowInsecure || n.skipCertVerify ? 1 : "",
      }) + frag;
    case "juicity":
      return `juicity://${encodeURIComponent(n.uuid)}:${encodeURIComponent(n.password)}@${host}:${n.port}` + qs({
        congestion_control: n.congestionControl || "bbr", sni: n.sni,
        allow_insecure: n.allowInsecure ? 1 : 0, pinned_certchain_sha256: n.pinnedCertHash,
      }) + frag;
    case "shadowquic":
      return `shadowquic://${encodeURIComponent(n.username)}:${encodeURIComponent(n.password)}@${host}:${n.port}` + qs({
        sni: n.sni, alpn: alpn || "h3", initial_mtu: n.initialMtu || "",
        congestion_control: n.congestionControl, zero_rtt: n.zeroRtt ? 1 : 0,
        over_stream: n.overStream ? 1 : 0,
      }) + frag;
    case "anytls":
      return `anytls://${encodeURIComponent(n.password)}@${host}:${n.port}` + qs({
        sni: n.sni, insecure: n.skipCertVerify ? 1 : "", alpn, fp: n.fingerprint,
      }) + frag;
    case "naive":
      return `naive+https://${encodeURIComponent(n.username)}:${encodeURIComponent(n.password)}@${host}:${n.port}${frag}`;
    case "mieru": {
      const userinfo = b64urlEncode(JSON.stringify({ username: n.username, password: n.password }));
      return `mierus://${userinfo}@${host}` + qs({ port: n.port, protocol: (n.network || "tcp").toUpperCase() }) + frag;
    }
    case "socks5":
      return `socks5://${n.username ? `${encodeURIComponent(n.username)}:${encodeURIComponent(n.password)}@` : ""}${host}:${n.port}${frag}`;
    case "http":
      return `${n.security === "tls" ? "https" : "http"}://${n.username ? `${encodeURIComponent(n.username)}:${encodeURIComponent(n.password)}@` : ""}${host}:${n.port}${frag}`;
    default:
      return "";
  }
}

// ---------- Clash / Mihomo YAML 渲染 ----------
// Mihomo 初始化时会拒绝不支持的 ssr protocol/obfs/cipher，一个坏节点会让整个订阅导入失败，
// 所以这类节点只保留在 /raw 分享链接里，不进 Clash YAML。
const MIHOMO_SSR_PROTOCOLS = new Set(["origin", "auth_sha1_v4", "auth_aes128_md5", "auth_aes128_sha1", "auth_chain_a", "auth_chain_b"]);
const MIHOMO_SSR_OBFS = new Set(["plain", "http_simple", "http_post", "random_head", "tls1.2_ticket_auth"]);
const MIHOMO_SSR_CIPHERS = new Set(["none", "rc4", "rc4-md5",
  "aes-128-cfb", "aes-192-cfb", "aes-256-cfb", "aes-128-ctr", "aes-192-ctr", "aes-256-ctr",
  "camellia-128-cfb", "camellia-192-cfb", "camellia-256-cfb",
  "bf-cfb", "cast5-cfb", "des-cfb", "idea-cfb", "rc2-cfb", "seed-cfb",
  "salsa20", "chacha20", "chacha20-ietf"]);
function ssrClashCompatible(protocol, obfs, cipher) {
  const proto = str(protocol || "origin").toLowerCase().replace(/_compatible$/, "");
  const ob = str(obfs || "plain").toLowerCase().replace(/_compatible$/, "");
  return MIHOMO_SSR_PROTOCOLS.has(proto) && MIHOMO_SSR_OBFS.has(ob)
    && MIHOMO_SSR_CIPHERS.has(str(cipher).toLowerCase());
}
// SS plugin 名归一化：上游 GUI 配置里常见 v2ray-plugin.exe / obfs-local，Mihomo 只认固定名字
const MIHOMO_SS_PLUGINS = new Set(["obfs", "v2ray-plugin", "gost-plugin", "shadow-tls", "restls"]);
function normalizeSsPlugin(plugin) {
  let name = str(plugin).toLowerCase().replace(/\.exe$/, "");
  if (name === "obfs-local" || name === "simple-obfs") name = "obfs";
  return MIHOMO_SS_PLUGINS.has(name) ? name : "";
}
// plugin_opts 原始字符串（k=v;k=v）转 Mihomo plugin-opts
function parsePluginOpts(raw) {
  const opts = {};
  for (const part of str(raw).split(";")) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    const k = part.slice(0, eq).trim().toLowerCase();
    const v = part.slice(eq + 1).trim();
    if (!v) continue;
    if (k === "obfs") opts.mode = v;
    else if (k === "obfs-host" || k === "host") opts.host = v;
    else if (k === "mode" || k === "path") opts[k] = v;
    else if (k === "tls" || k === "mux") opts[k] = v === "true" || v === "1";
  }
  return Object.keys(opts).length ? opts : null;
}
// Mihomo 要求 plugin-opts.mode 必填（v2ray-plugin 缺 mode 直接初始化报错），上游常省略，给默认值
function withPluginMode(plugin, opts) {
  const o = { ...(opts || {}) };
  if (!o.mode) {
    if (plugin === "v2ray-plugin" || plugin === "gost-plugin") o.mode = "websocket";
    else if (plugin === "obfs") o.mode = "http";
  }
  return Object.keys(o).length ? o : null;
}
// Noah 的 Clash Verge Rev 内核不支持 juicity（报 unsupport proxy type），同批加入的
// shadowquic/mieru 大概率也不支持，一并只保留在 /raw，避免逐个报错卡导入
const CLASH_UNSUPPORTED_TYPES = new Set(["juicity", "shadowquic", "mieru"]);
function clashProxy(n) {
  if (CLASH_UNSUPPORTED_TYPES.has(n.protocol)) return null;
  if (n.protocol === "ssr" && !ssrClashCompatible(n.ssrProtocol, n.obfs, n.method)) return null;
  // 来源本身是 clash 配置时原样透传（改名），保真度最高
  if (n.clashRaw) {
    const raw = JSON.parse(JSON.stringify(n.clashRaw));
    raw.name = n.name;
    if (raw.udp === undefined) raw.udp = true;
    if (raw.auth_str !== undefined && raw["auth-str"] === undefined) raw["auth-str"] = raw.auth_str;
    delete raw.auth_str;
    if (str(raw.type).toLowerCase() === "ss" && raw.plugin) {
      const plugin = normalizeSsPlugin(raw.plugin);
      if (!plugin) return null;
      raw.plugin = plugin;
      raw["plugin-opts"] = withPluginMode(plugin, isObj(raw["plugin-opts"]) ? raw["plugin-opts"] : null);
    }
    return raw;
  }
  const p = { name: n.name, type: n.protocol, server: n.server, port: n.port, udp: true };
  if (n.ports) p.ports = n.ports;
  const tlsFields = () => {
    if (n.sni) p.sni = n.sni;
    if (n.skipCertVerify) p["skip-cert-verify"] = true;
    if (n.alpn.length) p.alpn = n.alpn;
    if (n.fingerprint) p["client-fingerprint"] = n.fingerprint;
  };
  const transportFields = () => {
    const net = n.network || "tcp";
    if (net !== "tcp") p.network = net;
    if (net === "ws") p["ws-opts"] = { path: n.path || "/", ...(n.host ? { headers: { Host: n.host } } : {}) };
    if (net === "grpc") p["grpc-opts"] = { "grpc-service-name": n.serviceName || "" };
    if (net === "xhttp") p["xhttp-opts"] = { path: n.path || "/", ...(n.host ? { host: n.host } : {}), ...(n.mode ? { mode: n.mode } : {}) };
    if (net === "httpupgrade") { p.network = "ws"; p["ws-opts"] = { path: n.path || "/", ...(n.host ? { headers: { Host: n.host } } : {}), "v2ray-http-upgrade": true }; }
  };
  switch (n.protocol) {
    case "vless":
      p.uuid = n.uuid;
      if (n.flow) p.flow = n.flow;
      p.encryption = n.encryption && n.encryption !== "none" ? n.encryption : "";
      if (n.security === "tls" || n.security === "reality") p.tls = true;
      if (n.sni) p.servername = n.sni;
      if (n.skipCertVerify) p["skip-cert-verify"] = true;
      if (n.alpn.length) p.alpn = n.alpn;
      if (n.fingerprint) p["client-fingerprint"] = n.fingerprint;
      if (n.publicKey) p["reality-opts"] = { "public-key": n.publicKey, ...(n.shortId ? { "short-id": n.shortId } : {}) };
      transportFields();
      break;
    case "vmess":
      p.uuid = n.uuid; p.alterId = n.alterId || 0; p.cipher = n.cipher || "auto";
      if (n.security === "tls") p.tls = true;
      if (n.sni) p.servername = n.sni;
      if (n.skipCertVerify) p["skip-cert-verify"] = true;
      if (n.alpn.length) p.alpn = n.alpn;
      if (n.fingerprint) p["client-fingerprint"] = n.fingerprint;
      transportFields();
      break;
    case "trojan":
      p.password = n.password; tlsFields(); transportFields();
      break;
    case "ss":
      p.type = "ss"; p.cipher = n.method; p.password = n.password;
      if (n.plugin) {
        const plugin = normalizeSsPlugin(n.plugin);
        if (!plugin) return null; // Mihomo 不认识的 plugin 会让整个订阅导入失败
        p.plugin = plugin;
        const opts = n.pluginOpts && n.pluginOpts._raw ? parsePluginOpts(n.pluginOpts._raw) : n.pluginOpts;
        const withMode = withPluginMode(plugin, opts);
        if (withMode) p["plugin-opts"] = withMode;
      }
      break;
    case "ssr":
      p.type = "ssr"; p.cipher = n.method; p.password = n.password;
      p.protocol = str(n.ssrProtocol || "origin").toLowerCase().replace(/_compatible$/, "");
      if (n.ssrProtocolParam) p["protocol-param"] = n.ssrProtocolParam;
      p.obfs = str(n.obfs || "plain").toLowerCase().replace(/_compatible$/, "");
      if (n.obfsParam) p["obfs-param"] = n.obfsParam;
      break;
    case "hysteria":
      p["auth-str"] = n.authStr || n.password;
      if (n.hyProtocol) p.protocol = n.hyProtocol;
      if (n.up) p.up = String(n.up);
      if (n.down) p.down = String(n.down);
      if (n.obfs) p.obfs = n.obfs;
      tlsFields();
      break;
    case "hysteria2":
      p.password = n.password;
      if (n.up) p.up = String(n.up);
      if (n.down) p.down = String(n.down);
      if (n.obfs) { p.obfs = n.obfs; if (n.obfsPassword) p["obfs-password"] = n.obfsPassword; }
      tlsFields();
      break;
    case "tuic":
      p.uuid = n.uuid; p.password = n.password;
      if (n.congestionControl) p["congestion-controller"] = n.congestionControl;
      if (n.udpRelayMode) p["udp-relay-mode"] = n.udpRelayMode;
      tlsFields();
      break;
    case "anytls":
      p.password = n.password; tlsFields();
      break;
    case "juicity":
      p.uuid = n.uuid; p.password = n.password;
      if (n.congestionControl) p["congestion-controller"] = n.congestionControl;
      tlsFields();
      if (n.allowInsecure) p["skip-cert-verify"] = true;
      break;
    case "shadowquic":
      p.username = n.username; p.password = n.password;
      if (n.congestionControl) p["congestion-controller"] = n.congestionControl;
      if (n.zeroRtt) p["zero-rtt"] = true;
      if (n.overStream) p["udp-over-stream"] = true;
      tlsFields();
      break;
    case "mieru":
      p.username = n.username; p.password = n.password;
      p.transport = (n.network || "tcp").toUpperCase();
      if (n.ports) p["port-range"] = n.ports;
      break;
    case "socks5":
      if (n.username) { p.username = n.username; p.password = n.password; }
      break;
    case "http":
      if (n.username) { p.username = n.username; p.password = n.password; }
      if (n.security === "tls") p.tls = true;
      if (n.sni) p.sni = n.sni;
      break;
    case "naive":
      return null; // Mihomo 不支持 naive，Clash 输出中跳过
    default:
      return null;
  }
  return p;
}

function yamlScalar(v) {
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  const s = String(v);
  if (s === "") return '""';
  if (/^[A-Za-z0-9_][A-Za-z0-9_.\-/]*$/.test(s) && !/^(true|false|null|yes|no|on|off)$/i.test(s) && !/^\d+(\.\d+)?$/.test(s)) return s;
  return JSON.stringify(s);
}
function toYaml(value, indent = 0) {
  const pad = "  ".repeat(indent);
  if (Array.isArray(value)) {
    if (!value.length) return "[]";
    return value.map((item) => {
      if (isObj(item) || Array.isArray(item)) {
        const inner = toYaml(item, indent + 1);
        return `${pad}- ${inner.trimStart()}`;
      }
      return `${pad}- ${yamlScalar(item)}`;
    }).join("\n");
  }
  if (isObj(value)) {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined && v !== null);
    if (!entries.length) return "{}";
    return entries.map(([k, v]) => {
      if (isObj(v) || Array.isArray(v)) {
        if ((Array.isArray(v) && !v.length) || (isObj(v) && !Object.keys(v).length)) return `${pad}${k}: ${Array.isArray(v) ? "[]" : "{}"}`;
        return `${pad}${k}:\n${toYaml(v, indent + 1)}`;
      }
      return `${pad}${k}: ${yamlScalar(v)}`;
    }).join("\n");
  }
  return pad + yamlScalar(value);
}

function renderClashYaml(nodes, updatedAt) {
  const proxies = nodes.map(clashProxy).filter(Boolean);
  const names = proxies.map((p) => p.name);
  const config = {
    "mixed-port": 7890,
    "allow-lan": false,
    mode: "rule",
    "log-level": "info",
    ipv6: true,
    dns: {
      enable: true, ipv6: true, "enhanced-mode": "fake-ip",
      "fake-ip-range": "198.18.0.1/16",
      nameserver: ["https://dns.alidns.com/dns-query", "https://doh.pub/dns-query"],
      fallback: ["https://dns.google/dns-query", "https://cloudflare-dns.com/dns-query"],
    },
    proxies,
    "proxy-groups": [
      { name: "节点选择", type: "select", proxies: ["自动选择", ...names] },
      { name: "自动选择", type: "url-test", url: "https://www.gstatic.com/generate_204", interval: 300, tolerance: 50, proxies: names },
    ],
    rules: ["GEOIP,CN,DIRECT", "MATCH,节点选择"],
  };
  return `# proxy-sub generated at ${new Date(updatedAt).toISOString()} nodes=${proxies.length}\n` + toYaml(config) + "\n";
}

// ---------- 抓取 ----------
async function fetchText(url) {
  let lastError = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const resp = await fetch(url, {
        headers: { "User-Agent": "proxy-sub/2.0 (+cloudflare-worker)", Accept: "text/plain, application/json, */*" },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        cf: { cacheTtl: 900, cacheEverything: true },
      });
      if (resp.ok) return { ok: true, text: await resp.text(), status: resp.status };
      lastError = `http-${resp.status}`;
      if (resp.status !== 429 && resp.status < 500) break;
    } catch (e) {
      lastError = e && e.name === "TimeoutError" ? "timeout" : "fetch-error";
    }
    if (attempt === 0) await new Promise((r) => setTimeout(r, 1200));
  }
  return { ok: false, text: "", status: 0, error: lastError };
}

async function processSource(source) {
  const started = Date.now();
  const primary = await fetchText(GITLAB_RAW + source.path);
  let used = "gitlab";
  let result = primary.ok ? parseContent(primary.text, source) : null;
  // 镜像只同步了 backup/ 树，根目录类别在镜像上必 404，不浪费子请求
  if ((!primary.ok || !result || result.nodes.length === 0) && source.path.startsWith("backup/")) {
    const mirror = await fetchText(MIRROR_RAW + source.path);
    if (mirror.ok) {
      const mirrorResult = parseContent(mirror.text, source);
      if (mirrorResult.nodes.length > 0 || !result) {
        result = mirrorResult;
        used = "mirror";
      }
    } else if (!result) {
      return { source: source.id, ok: false, error: primary.error || mirror.error || "fetch-failed",
        nodes: [], dropped: [], format: "", via: "", ms: Date.now() - started };
    }
  }
  if (!result) {
    return { source: source.id, ok: false, error: primary.error || "fetch-failed",
      nodes: [], dropped: [], format: "", via: "", ms: Date.now() - started };
  }
  return { source: source.id, ok: result.nodes.length > 0, error: result.nodes.length ? "" : "no-valid-nodes",
    nodes: result.nodes, dropped: result.dropped, format: result.format, via: used, ms: Date.now() - started };
}

async function pool(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      try { results[i] = await fn(items[i]); }
      catch (e) { results[i] = { source: items[i].id, ok: false, error: String(e && e.message || e), nodes: [], dropped: [], format: "", via: "", ms: 0 }; }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

// ---------- 缓存与刷新 ----------
// KV 只用一个 key "state"：{updatedAt, batch, sources:{id:{updatedAt,ok,error,format,via,dropped,nodes}}}
// 每次刷新抓一批源（BATCH_SIZE 个），cron 轮转补齐全部；失败源保留旧节点（last-good）。
let memoryState = null; // 无 KV 绑定时的内存兜底（冷启动丢失，靠 cron/请求重抓）
async function loadState(env) {
  const kv = env && env.SUB_KV;
  if (!kv) return memoryState || { updatedAt: 0, batch: 0, sources: {} };
  const v = await kv.get("state", "json").catch(() => null);
  return v && isObj(v.sources) ? v : { updatedAt: 0, batch: 0, sources: {} };
}
async function saveState(env, state) {
  memoryState = state;
  const kv = env && env.SUB_KV;
  if (kv) await kv.put("state", JSON.stringify(state));
}

async function refresh(env, { all = false } = {}) {
  const state = await loadState(env);
  const batches = Math.max(1, Math.ceil(SOURCES.length / BATCH_SIZE));
  const batch = all ? 0 : (Number.isInteger(state.batch) ? state.batch % batches : 0);
  const slice = all ? SOURCES : SOURCES.slice(batch * BATCH_SIZE, (batch + 1) * BATCH_SIZE);
  const results = await pool(slice, CONCURRENCY, processSource);
  const now = Date.now();
  for (const r of results) {
    const old = state.sources[r.source];
    state.sources[r.source] = {
      updatedAt: now, ok: r.ok, error: r.error, format: r.format, via: r.via, dropped: r.dropped,
      nodes: r.ok || !(old && old.nodes && old.nodes.length) ? r.nodes : old.nodes,
    };
  }
  state.updatedAt = now;
  state.batch = all ? 0 : (batch + 1) % batches;
  await saveState(env, state);
  return { results, batch, batches };
}

function nodesFromState(state) {
  const perSource = SOURCES.map((s) => {
    const c = state.sources[s.id];
    return { source: s.id, path: s.path, ok: !!(c && c.ok),
      error: c ? c.error : "not-fetched-yet", format: c ? c.format : "", via: c ? c.via : "",
      updatedAt: c ? c.updatedAt : 0, dropped: c ? c.dropped : [],
      nodes: c && Array.isArray(c.nodes) ? c.nodes : [] };
  });
  const seen = new Map();
  for (const ps of perSource) {
    for (const raw of ps.nodes) {
      const n = makeNode(raw.protocol, raw, { id: ps.source });
      if (validateNode(n)) continue;
      const key = nodeKey(n);
      if (!seen.has(key)) seen.set(key, n);
    }
  }
  const order = { hysteria2: 0, hysteria: 1, vless: 2, vmess: 3, trojan: 4, ss: 5, ssr: 6, tuic: 7, anytls: 8, juicity: 9, shadowquic: 10, naive: 11, mieru: 12, socks5: 13, http: 14 };
  const nodes = [...seen.values()].sort((a, b) =>
    (order[a.protocol] - order[b.protocol]) || a.source.localeCompare(b.source) || a.server.localeCompare(b.server));
  assignNames(nodes);
  return { nodes, perSource, updatedAt: state.updatedAt || 0 };
}

async function ensureData(env, ctx) {
  let state = await loadState(env);
  let data = nodesFromState(state);
  const fetchedCount = Object.keys(state.sources).length;
  if (!data.nodes.length || fetchedCount < SOURCES.length) {
    // 冷启动或还没轮转完：同步补一批；已有节点时其余靠 cron
    if (!data.nodes.length) {
      await refresh(env);
      state = await loadState(env);
      data = nodesFromState(state);
    } else if (ctx && ctx.waitUntil) {
      ctx.waitUntil(refresh(env).catch(() => {}));
    }
  } else if (Date.now() - data.updatedAt > CACHE_TTL_MS && ctx && ctx.waitUntil) {
    ctx.waitUntil(refresh(env).catch(() => {}));
  }
  return data;
}

// ---------- HTTP ----------
function textResponse(body, contentType = "text/plain; charset=UTF-8", extra = {}) {
  return new Response(body, { status: 200, headers: {
    "Content-Type": contentType, "Cache-Control": "max-age=0, no-cache, no-store", ...extra } });
}
function filterNodes(nodes, url) {
  const only = str(url.searchParams.get("only")).split(",").filter(Boolean);
  const exclude = str(url.searchParams.get("exclude")).split(",").filter(Boolean);
  return nodes.filter((n) =>
    (!only.length || only.includes(n.protocol)) && !exclude.includes(n.protocol));
}

async function handleRequest(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (env && env.SUB_TOKEN && path !== "/debug" && path !== "/update") {
    if (url.searchParams.get("token") !== env.SUB_TOKEN) return new Response("unauthorized", { status: 401 });
  }
  if (path === "/debug" || path === "/update") {
    if (!env || !env.DEBUG_TOKEN || url.searchParams.get("token") !== env.DEBUG_TOKEN) {
      return new Response("debug disabled or bad token", { status: 403 });
    }
    if (path === "/update") {
      const r = await refresh(env, { all: url.searchParams.get("all") === "1" });
      return textResponse(JSON.stringify({ refreshed: r.results.map((x) => ({
        source: x.source, ok: x.ok, error: x.error, format: x.format, via: x.via, nodes: x.nodes.length, dropped: x.dropped,
      })), batch: r.batch, batches: r.batches }, null, 2), "application/json; charset=UTF-8");
    }
    const data = nodesFromState(await loadState(env));
    const byProtocol = {};
    for (const n of data.nodes) byProtocol[n.protocol] = (byProtocol[n.protocol] || 0) + 1;
    return textResponse(JSON.stringify({
      updatedAt: data.updatedAt ? new Date(data.updatedAt).toISOString() : null,
      totalNodes: data.nodes.length, byProtocol,
      sources: data.perSource.map((p) => ({ source: p.source, path: p.path, ok: p.ok, error: p.error,
        format: p.format, via: p.via, nodes: p.nodes.length, dropped: p.dropped,
        updatedAt: p.updatedAt ? new Date(p.updatedAt).toISOString() : null })),
    }, null, 2), "application/json; charset=UTF-8");
  }

  const data = await ensureData(env, ctx);
  const nodes = filterNodes(data.nodes, url);
  if (!nodes.length) return new Response("no nodes available yet, try again shortly", { status: 503 });

  if (path === "/clash.yaml" || path === "/clash" || path === "/yaml") {
    return textResponse(renderClashYaml(nodes, data.updatedAt || Date.now()), "text/yaml; charset=UTF-8", {
      "Content-Disposition": 'attachment; filename="proxy-sub.yaml"',
      "profile-update-interval": "6",
    });
  }
  const links = nodes.map(renderShareLink).filter(Boolean);
  if (path === "/raw") return textResponse(links.join("\n") + "\n");
  // 默认 Base64 订阅
  return textResponse(b64encode(links.join("\n")), "text/plain; charset=UTF-8", {
    "profile-update-interval": "6",
    "subscription-userinfo": "upload=0; download=0; total=0; expire=0",
  });
}

export default {
  async fetch(request, env, ctx) {
    try { return await handleRequest(request, env, ctx); }
    catch (e) { return new Response(`Error: ${e && e.message || e}`, { status: 500 }); }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(refresh(env).catch(() => {}));
  },
};

// 供本地测试
export const __test = { parseContent, processSource, renderShareLink, renderClashYaml, validateNode, nodeKey, assignNames, splitHostPort, extractLinks, parseShareLink, SOURCES };

