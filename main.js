"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target2, all) => {
  for (var name in all)
    __defProp(target2, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key2 of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key2) && key2 !== except)
        __defProp(to, key2, { get: () => from[key2], enumerable: !(desc = __getOwnPropDesc(from, key2)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target2) => (target2 = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target2, "default", { value: mod, enumerable: true }) : target2,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// node_modules/yaml/dist/nodes/identity.js
var require_identity = __commonJS({
  "node_modules/yaml/dist/nodes/identity.js"(exports2) {
    "use strict";
    var ALIAS = /* @__PURE__ */ Symbol.for("yaml.alias");
    var DOC = /* @__PURE__ */ Symbol.for("yaml.document");
    var MAP = /* @__PURE__ */ Symbol.for("yaml.map");
    var PAIR = /* @__PURE__ */ Symbol.for("yaml.pair");
    var SCALAR = /* @__PURE__ */ Symbol.for("yaml.scalar");
    var SEQ = /* @__PURE__ */ Symbol.for("yaml.seq");
    var NODE_TYPE = /* @__PURE__ */ Symbol.for("yaml.node.type");
    var isAlias2 = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
    var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
    var isMap3 = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
    var isPair2 = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
    var isScalar2 = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
    var isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
    function isCollection(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case MAP:
          case SEQ:
            return true;
        }
      return false;
    }
    function isNode2(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case ALIAS:
          case MAP:
          case SCALAR:
          case SEQ:
            return true;
        }
      return false;
    }
    var hasAnchor = (node) => (isScalar2(node) || isCollection(node)) && !!node.anchor;
    exports2.ALIAS = ALIAS;
    exports2.DOC = DOC;
    exports2.MAP = MAP;
    exports2.NODE_TYPE = NODE_TYPE;
    exports2.PAIR = PAIR;
    exports2.SCALAR = SCALAR;
    exports2.SEQ = SEQ;
    exports2.hasAnchor = hasAnchor;
    exports2.isAlias = isAlias2;
    exports2.isCollection = isCollection;
    exports2.isDocument = isDocument;
    exports2.isMap = isMap3;
    exports2.isNode = isNode2;
    exports2.isPair = isPair2;
    exports2.isScalar = isScalar2;
    exports2.isSeq = isSeq;
  }
});

// node_modules/yaml/dist/visit.js
var require_visit = __commonJS({
  "node_modules/yaml/dist/visit.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var BREAK = /* @__PURE__ */ Symbol("break visit");
    var SKIP = /* @__PURE__ */ Symbol("skip children");
    var REMOVE = /* @__PURE__ */ Symbol("remove node");
    function visit3(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        visit_(null, node, visitor_, Object.freeze([]));
    }
    visit3.BREAK = BREAK;
    visit3.SKIP = SKIP;
    visit3.REMOVE = REMOVE;
    function visit_(key2, node, visitor, path) {
      const ctrl = callVisitor(key2, node, visitor, path);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key2, path, ctrl);
        return visit_(key2, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = visit_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = visit_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = visit_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    async function visitAsync(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        await visitAsync_(null, node, visitor_, Object.freeze([]));
    }
    visitAsync.BREAK = BREAK;
    visitAsync.SKIP = SKIP;
    visitAsync.REMOVE = REMOVE;
    async function visitAsync_(key2, node, visitor, path) {
      const ctrl = await callVisitor(key2, node, visitor, path);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key2, path, ctrl);
        return visitAsync_(key2, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = await visitAsync_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = await visitAsync_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = await visitAsync_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    function initVisitor(visitor) {
      if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
        return Object.assign({
          Alias: visitor.Node,
          Map: visitor.Node,
          Scalar: visitor.Node,
          Seq: visitor.Node
        }, visitor.Value && {
          Map: visitor.Value,
          Scalar: visitor.Value,
          Seq: visitor.Value
        }, visitor.Collection && {
          Map: visitor.Collection,
          Seq: visitor.Collection
        }, visitor);
      }
      return visitor;
    }
    function callVisitor(key2, node, visitor, path) {
      if (typeof visitor === "function")
        return visitor(key2, node, path);
      if (identity.isMap(node))
        return visitor.Map?.(key2, node, path);
      if (identity.isSeq(node))
        return visitor.Seq?.(key2, node, path);
      if (identity.isPair(node))
        return visitor.Pair?.(key2, node, path);
      if (identity.isScalar(node))
        return visitor.Scalar?.(key2, node, path);
      if (identity.isAlias(node))
        return visitor.Alias?.(key2, node, path);
      return void 0;
    }
    function replaceNode(key2, path, node) {
      const parent = path[path.length - 1];
      if (identity.isCollection(parent)) {
        parent.items[key2] = node;
      } else if (identity.isPair(parent)) {
        if (key2 === "key")
          parent.key = node;
        else
          parent.value = node;
      } else if (identity.isDocument(parent)) {
        parent.contents = node;
      } else {
        const pt = identity.isAlias(parent) ? "alias" : "scalar";
        throw new Error(`Cannot replace node with ${pt} parent`);
      }
    }
    exports2.visit = visit3;
    exports2.visitAsync = visitAsync;
  }
});

// node_modules/yaml/dist/doc/directives.js
var require_directives = __commonJS({
  "node_modules/yaml/dist/doc/directives.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var visit3 = require_visit();
    var escapeChars = {
      "!": "%21",
      ",": "%2C",
      "[": "%5B",
      "]": "%5D",
      "{": "%7B",
      "}": "%7D"
    };
    var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
    var Directives = class _Directives {
      constructor(yaml, tags) {
        this.docStart = null;
        this.docEnd = false;
        this.yaml = Object.assign({}, _Directives.defaultYaml, yaml);
        this.tags = Object.assign({}, _Directives.defaultTags, tags);
      }
      clone() {
        const copy = new _Directives(this.yaml, this.tags);
        copy.docStart = this.docStart;
        return copy;
      }
      /**
       * During parsing, get a Directives instance for the current document and
       * update the stream state according to the current version's spec.
       */
      atDocument() {
        const res = new _Directives(this.yaml, this.tags);
        switch (this.yaml.version) {
          case "1.1":
            this.atNextDocument = true;
            break;
          case "1.2":
            this.atNextDocument = false;
            this.yaml = {
              explicit: _Directives.defaultYaml.explicit,
              version: "1.2"
            };
            this.tags = Object.assign({}, _Directives.defaultTags);
            break;
        }
        return res;
      }
      /**
       * @param onError - May be called even if the action was successful
       * @returns `true` on success
       */
      add(line, onError) {
        if (this.atNextDocument) {
          this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
          this.tags = Object.assign({}, _Directives.defaultTags);
          this.atNextDocument = false;
        }
        const parts = line.trim().split(/[ \t]+/);
        const name = parts.shift();
        switch (name) {
          case "%TAG": {
            if (parts.length !== 2) {
              onError(0, "%TAG directive should contain exactly two parts");
              if (parts.length < 2)
                return false;
            }
            const [handle, prefix] = parts;
            this.tags[handle] = prefix;
            return true;
          }
          case "%YAML": {
            this.yaml.explicit = true;
            if (parts.length !== 1) {
              onError(0, "%YAML directive should contain exactly one part");
              return false;
            }
            const [version] = parts;
            if (version === "1.1" || version === "1.2") {
              this.yaml.version = version;
              return true;
            } else {
              const isValid = /^\d+\.\d+$/.test(version);
              onError(6, `Unsupported YAML version ${version}`, isValid);
              return false;
            }
          }
          default:
            onError(0, `Unknown directive ${name}`, true);
            return false;
        }
      }
      /**
       * Resolves a tag, matching handles to those defined in %TAG directives.
       *
       * @returns Resolved tag, which may also be the non-specific tag `'!'` or a
       *   `'!local'` tag, or `null` if unresolvable.
       */
      tagName(source, onError) {
        if (source === "!")
          return "!";
        if (source[0] !== "!") {
          onError(`Not a valid tag: ${source}`);
          return null;
        }
        if (source[1] === "<") {
          const verbatim = source.slice(2, -1);
          if (verbatim === "!" || verbatim === "!!") {
            onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
            return null;
          }
          if (source[source.length - 1] !== ">")
            onError("Verbatim tags must end with a >");
          return verbatim;
        }
        const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
        if (!suffix)
          onError(`The ${source} tag has no suffix`);
        const prefix = this.tags[handle];
        if (prefix) {
          try {
            return prefix + decodeURIComponent(suffix);
          } catch (error) {
            onError(String(error));
            return null;
          }
        }
        if (handle === "!")
          return source;
        onError(`Could not resolve tag: ${source}`);
        return null;
      }
      /**
       * Given a fully resolved tag, returns its printable string form,
       * taking into account current tag prefixes and defaults.
       */
      tagString(tag) {
        for (const [handle, prefix] of Object.entries(this.tags)) {
          if (tag.startsWith(prefix))
            return handle + escapeTagName(tag.substring(prefix.length));
        }
        return tag[0] === "!" ? tag : `!<${tag}>`;
      }
      toString(doc) {
        const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
        const tagEntries = Object.entries(this.tags);
        let tagNames;
        if (doc && tagEntries.length > 0 && identity.isNode(doc.contents)) {
          const tags = {};
          visit3.visit(doc.contents, (_key, node) => {
            if (identity.isNode(node) && node.tag)
              tags[node.tag] = true;
          });
          tagNames = Object.keys(tags);
        } else
          tagNames = [];
        for (const [handle, prefix] of tagEntries) {
          if (handle === "!!" && prefix === "tag:yaml.org,2002:")
            continue;
          if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
            lines.push(`%TAG ${handle} ${prefix}`);
        }
        return lines.join("\n");
      }
    };
    Directives.defaultYaml = { explicit: false, version: "1.2" };
    Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };
    exports2.Directives = Directives;
  }
});

// node_modules/yaml/dist/doc/anchors.js
var require_anchors = __commonJS({
  "node_modules/yaml/dist/doc/anchors.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var visit3 = require_visit();
    function anchorIsValid(anchor) {
      if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
        const sa = JSON.stringify(anchor);
        const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
        throw new Error(msg);
      }
      return true;
    }
    function anchorNames(root) {
      const anchors = /* @__PURE__ */ new Set();
      visit3.visit(root, {
        Value(_key, node) {
          if (node.anchor)
            anchors.add(node.anchor);
        }
      });
      return anchors;
    }
    function findNewAnchor(prefix, exclude) {
      for (let i = 1; true; ++i) {
        const name = `${prefix}${i}`;
        if (!exclude.has(name))
          return name;
      }
    }
    function createNodeAnchors(doc, prefix) {
      const aliasObjects = [];
      const sourceObjects = /* @__PURE__ */ new Map();
      let prevAnchors = null;
      return {
        onAnchor: (source) => {
          aliasObjects.push(source);
          prevAnchors ?? (prevAnchors = anchorNames(doc));
          const anchor = findNewAnchor(prefix, prevAnchors);
          prevAnchors.add(anchor);
          return anchor;
        },
        /**
         * With circular references, the source node is only resolved after all
         * of its child nodes are. This is why anchors are set only after all of
         * the nodes have been created.
         */
        setAnchors: () => {
          for (const source of aliasObjects) {
            const ref = sourceObjects.get(source);
            if (typeof ref === "object" && ref.anchor && (identity.isScalar(ref.node) || identity.isCollection(ref.node))) {
              ref.node.anchor = ref.anchor;
            } else {
              const error = new Error("Failed to resolve repeated object (this should not happen)");
              error.source = source;
              throw error;
            }
          }
        },
        sourceObjects
      };
    }
    exports2.anchorIsValid = anchorIsValid;
    exports2.anchorNames = anchorNames;
    exports2.createNodeAnchors = createNodeAnchors;
    exports2.findNewAnchor = findNewAnchor;
  }
});

// node_modules/yaml/dist/doc/applyReviver.js
var require_applyReviver = __commonJS({
  "node_modules/yaml/dist/doc/applyReviver.js"(exports2) {
    "use strict";
    function applyReviver(reviver, obj, key2, val) {
      if (val && typeof val === "object") {
        if (Array.isArray(val)) {
          for (let i = 0, len = val.length; i < len; ++i) {
            const v0 = val[i];
            const v1 = applyReviver(reviver, val, String(i), v0);
            if (v1 === void 0)
              delete val[i];
            else if (v1 !== v0)
              val[i] = v1;
          }
        } else if (val instanceof Map) {
          for (const k of Array.from(val.keys())) {
            const v0 = val.get(k);
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              val.delete(k);
            else if (v1 !== v0)
              val.set(k, v1);
          }
        } else if (val instanceof Set) {
          for (const v0 of Array.from(val)) {
            const v1 = applyReviver(reviver, val, v0, v0);
            if (v1 === void 0)
              val.delete(v0);
            else if (v1 !== v0) {
              val.delete(v0);
              val.add(v1);
            }
          }
        } else {
          for (const [k, v0] of Object.entries(val)) {
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              delete val[k];
            else if (v1 !== v0)
              val[k] = v1;
          }
        }
      }
      return reviver.call(obj, key2, val);
    }
    exports2.applyReviver = applyReviver;
  }
});

// node_modules/yaml/dist/nodes/toJS.js
var require_toJS = __commonJS({
  "node_modules/yaml/dist/nodes/toJS.js"(exports2) {
    "use strict";
    var identity = require_identity();
    function toJS(value, arg, ctx) {
      if (Array.isArray(value))
        return value.map((v, i) => toJS(v, String(i), ctx));
      if (value && typeof value.toJSON === "function") {
        if (!ctx || !identity.hasAnchor(value))
          return value.toJSON(arg, ctx);
        const data = { aliasCount: 0, count: 1, res: void 0 };
        ctx.anchors.set(value, data);
        ctx.onCreate = (res2) => {
          data.res = res2;
          delete ctx.onCreate;
        };
        const res = value.toJSON(arg, ctx);
        if (ctx.onCreate)
          ctx.onCreate(res);
        return res;
      }
      if (typeof value === "bigint" && !ctx?.keep)
        return Number(value);
      return value;
    }
    exports2.toJS = toJS;
  }
});

// node_modules/yaml/dist/nodes/Node.js
var require_Node = __commonJS({
  "node_modules/yaml/dist/nodes/Node.js"(exports2) {
    "use strict";
    var applyReviver = require_applyReviver();
    var identity = require_identity();
    var toJS = require_toJS();
    var NodeBase = class {
      constructor(type) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: type });
      }
      /** Create a copy of this node.  */
      clone() {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** A plain JavaScript representation of this node. */
      toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        if (!identity.isDocument(doc))
          throw new TypeError("A document argument is required");
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc,
          keep: true,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this, "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
    };
    exports2.NodeBase = NodeBase;
  }
});

// node_modules/yaml/dist/nodes/Alias.js
var require_Alias = __commonJS({
  "node_modules/yaml/dist/nodes/Alias.js"(exports2) {
    "use strict";
    var anchors = require_anchors();
    var visit3 = require_visit();
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var Alias = class extends Node.NodeBase {
      constructor(source) {
        super(identity.ALIAS);
        this.source = source;
        Object.defineProperty(this, "tag", {
          set() {
            throw new Error("Alias nodes cannot have tags");
          }
        });
      }
      /**
       * Resolve the value of this alias within `doc`, finding the last
       * instance of the `source` anchor before this node.
       */
      resolve(doc, ctx) {
        if (ctx?.maxAliasCount === 0)
          throw new ReferenceError("Alias resolution is disabled");
        let nodes;
        if (ctx?.aliasResolveCache) {
          nodes = ctx.aliasResolveCache;
        } else {
          nodes = [];
          visit3.visit(doc, {
            Node: (_key, node) => {
              if (identity.isAlias(node) || identity.hasAnchor(node))
                nodes.push(node);
            }
          });
          if (ctx)
            ctx.aliasResolveCache = nodes;
        }
        let found = void 0;
        for (const node of nodes) {
          if (node === this)
            break;
          if (node.anchor === this.source)
            found = node;
        }
        if (found && ctx) {
          const { anchors: anchors2, doc: doc2, maxAliasCount } = ctx;
          let data = anchors2.get(found);
          if (!data) {
            toJS.toJS(found, null, ctx);
            data = anchors2.get(found);
          }
          if (data?.res === void 0) {
            const msg = "This should not happen: Alias anchor was not resolved?";
            throw new ReferenceError(msg);
          }
          if (maxAliasCount >= 0) {
            data.count += 1;
            if (data.aliasCount === 0)
              data.aliasCount = getAliasCount(doc2, found, anchors2);
            if (data.count * data.aliasCount > maxAliasCount) {
              const msg = "Excessive alias count indicates a resource exhaustion attack";
              throw new ReferenceError(msg);
            }
          }
        }
        return found;
      }
      toJSON(_arg, ctx) {
        if (!ctx)
          return { source: this.source };
        const source = this.resolve(ctx.doc, ctx);
        if (!source) {
          const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
          throw new ReferenceError(msg);
        }
        return ctx.anchors.get(source).res;
      }
      toString(ctx, _onComment, _onChompKeep) {
        const src = `*${this.source}`;
        if (ctx) {
          anchors.anchorIsValid(this.source);
          if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
            const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
            throw new Error(msg);
          }
          if (ctx.implicitKey)
            return `${src} `;
        }
        return src;
      }
    };
    function getAliasCount(doc, node, anchors2) {
      if (identity.isAlias(node)) {
        const source = node.resolve(doc);
        const anchor = anchors2 && source && anchors2.get(source);
        return anchor ? anchor.count * anchor.aliasCount : 0;
      } else if (identity.isCollection(node)) {
        let count = 0;
        for (const item of node.items) {
          const c = getAliasCount(doc, item, anchors2);
          if (c > count)
            count = c;
        }
        return count;
      } else if (identity.isPair(node)) {
        const kc = getAliasCount(doc, node.key, anchors2);
        const vc = getAliasCount(doc, node.value, anchors2);
        return Math.max(kc, vc);
      }
      return 1;
    }
    exports2.Alias = Alias;
  }
});

// node_modules/yaml/dist/nodes/Scalar.js
var require_Scalar = __commonJS({
  "node_modules/yaml/dist/nodes/Scalar.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
    var Scalar = class extends Node.NodeBase {
      constructor(value) {
        super(identity.SCALAR);
        this.value = value;
      }
      toJSON(arg, ctx) {
        return ctx?.keep ? this.value : toJS.toJS(this.value, arg, ctx);
      }
      toString() {
        return String(this.value);
      }
    };
    Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
    Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
    Scalar.PLAIN = "PLAIN";
    Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
    Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";
    exports2.Scalar = Scalar;
    exports2.isScalarValue = isScalarValue;
  }
});

// node_modules/yaml/dist/doc/createNode.js
var require_createNode = __commonJS({
  "node_modules/yaml/dist/doc/createNode.js"(exports2) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var defaultTagPrefix = "tag:yaml.org,2002:";
    function findTagObject(value, tagName, tags) {
      if (tagName) {
        const match = tags.filter((t) => t.tag === tagName);
        const tagObj = match.find((t) => !t.format) ?? match[0];
        if (!tagObj)
          throw new Error(`Tag ${tagName} not found`);
        return tagObj;
      }
      return tags.find((t) => t.identify?.(value) && !t.format);
    }
    function createNode(value, tagName, ctx) {
      if (identity.isDocument(value))
        value = value.contents;
      if (identity.isNode(value))
        return value;
      if (identity.isPair(value)) {
        const map = ctx.schema[identity.MAP].createNode?.(ctx.schema, null, ctx);
        map.items.push(value);
        return map;
      }
      if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
        value = value.valueOf();
      }
      const { aliasDuplicateObjects, onAnchor, onTagObj, schema, sourceObjects } = ctx;
      let ref = void 0;
      if (aliasDuplicateObjects && value && typeof value === "object") {
        ref = sourceObjects.get(value);
        if (ref) {
          ref.anchor ?? (ref.anchor = onAnchor(value));
          return new Alias.Alias(ref.anchor);
        } else {
          ref = { anchor: null, node: null };
          sourceObjects.set(value, ref);
        }
      }
      if (tagName?.startsWith("!!"))
        tagName = defaultTagPrefix + tagName.slice(2);
      let tagObj = findTagObject(value, tagName, schema.tags);
      if (!tagObj) {
        if (value && typeof value.toJSON === "function") {
          value = value.toJSON();
        }
        if (!value || typeof value !== "object") {
          const node2 = new Scalar.Scalar(value);
          if (ref)
            ref.node = node2;
          return node2;
        }
        tagObj = value instanceof Map ? schema[identity.MAP] : Symbol.iterator in Object(value) ? schema[identity.SEQ] : schema[identity.MAP];
      }
      if (onTagObj) {
        onTagObj(tagObj);
        delete ctx.onTagObj;
      }
      const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar.Scalar(value);
      if (tagName)
        node.tag = tagName;
      else if (!tagObj.default)
        node.tag = tagObj.tag;
      if (ref)
        ref.node = node;
      return node;
    }
    exports2.createNode = createNode;
  }
});

// node_modules/yaml/dist/nodes/Collection.js
var require_Collection = __commonJS({
  "node_modules/yaml/dist/nodes/Collection.js"(exports2) {
    "use strict";
    var createNode = require_createNode();
    var identity = require_identity();
    var Node = require_Node();
    function collectionFromPath(schema, path, value) {
      let v = value;
      for (let i = path.length - 1; i >= 0; --i) {
        const k = path[i];
        if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
          const a = [];
          a[k] = v;
          v = a;
        } else {
          v = /* @__PURE__ */ new Map([[k, v]]);
        }
      }
      return createNode.createNode(v, void 0, {
        aliasDuplicateObjects: false,
        keepUndefined: false,
        onAnchor: () => {
          throw new Error("This should not happen, please report a bug.");
        },
        schema,
        sourceObjects: /* @__PURE__ */ new Map()
      });
    }
    var isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;
    var Collection = class extends Node.NodeBase {
      constructor(type, schema) {
        super(type);
        Object.defineProperty(this, "schema", {
          value: schema,
          configurable: true,
          enumerable: false,
          writable: true
        });
      }
      /**
       * Create a copy of this collection.
       *
       * @param schema - If defined, overwrites the original's schema
       */
      clone(schema) {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (schema)
          copy.schema = schema;
        copy.items = copy.items.map((it) => identity.isNode(it) || identity.isPair(it) ? it.clone(schema) : it);
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /**
       * Adds a value to the collection. For `!!map` and `!!omap` the value must
       * be a Pair instance or a `{ key, value }` object, which may not have a key
       * that already exists in the map.
       */
      addIn(path, value) {
        if (isEmptyPath(path))
          this.add(value);
        else {
          const [key2, ...rest] = path;
          const node = this.get(key2, true);
          if (identity.isCollection(node))
            node.addIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key2, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key2}. Remaining path: ${rest}`);
        }
      }
      /**
       * Removes a value from the collection.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        const [key2, ...rest] = path;
        if (rest.length === 0)
          return this.delete(key2);
        const node = this.get(key2, true);
        if (identity.isCollection(node))
          return node.deleteIn(rest);
        else
          throw new Error(`Expected YAML collection at ${key2}. Remaining path: ${rest}`);
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        const [key2, ...rest] = path;
        const node = this.get(key2, true);
        if (rest.length === 0)
          return !keepScalar && identity.isScalar(node) ? node.value : node;
        else
          return identity.isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
      }
      hasAllNullValues(allowScalar) {
        return this.items.every((node) => {
          if (!identity.isPair(node))
            return false;
          const n = node.value;
          return n == null || allowScalar && identity.isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
        });
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       */
      hasIn(path) {
        const [key2, ...rest] = path;
        if (rest.length === 0)
          return this.has(key2);
        const node = this.get(key2, true);
        return identity.isCollection(node) ? node.hasIn(rest) : false;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        const [key2, ...rest] = path;
        if (rest.length === 0) {
          this.set(key2, value);
        } else {
          const node = this.get(key2, true);
          if (identity.isCollection(node))
            node.setIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key2, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key2}. Remaining path: ${rest}`);
        }
      }
    };
    exports2.Collection = Collection;
    exports2.collectionFromPath = collectionFromPath;
    exports2.isEmptyPath = isEmptyPath;
  }
});

// node_modules/yaml/dist/stringify/stringifyComment.js
var require_stringifyComment = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyComment.js"(exports2) {
    "use strict";
    var stringifyComment = (str) => str.replace(/^(?!$)(?: $)?/gm, "#");
    function indentComment(comment, indent) {
      if (/^\n+$/.test(comment))
        return comment.substring(1);
      return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
    }
    var lineComment = (str, indent, comment) => str.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str.endsWith(" ") ? "" : " ") + comment;
    exports2.indentComment = indentComment;
    exports2.lineComment = lineComment;
    exports2.stringifyComment = stringifyComment;
  }
});

// node_modules/yaml/dist/stringify/foldFlowLines.js
var require_foldFlowLines = __commonJS({
  "node_modules/yaml/dist/stringify/foldFlowLines.js"(exports2) {
    "use strict";
    var FOLD_FLOW = "flow";
    var FOLD_BLOCK = "block";
    var FOLD_QUOTED = "quoted";
    function foldFlowLines(text2, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
      if (!lineWidth || lineWidth < 0)
        return text2;
      if (lineWidth < minContentWidth)
        minContentWidth = 0;
      const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
      if (text2.length <= endStep)
        return text2;
      const folds = [];
      const escapedFolds = {};
      let end2 = lineWidth - indent.length;
      if (typeof indentAtStart === "number") {
        if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
          folds.push(0);
        else
          end2 = lineWidth - indentAtStart;
      }
      let split = void 0;
      let prev = void 0;
      let overflow = false;
      let i = -1;
      let escStart = -1;
      let escEnd = -1;
      if (mode === FOLD_BLOCK) {
        i = consumeMoreIndentedLines(text2, i, indent.length);
        if (i !== -1)
          end2 = i + endStep;
      }
      for (let ch; ch = text2[i += 1]; ) {
        if (mode === FOLD_QUOTED && ch === "\\") {
          escStart = i;
          switch (text2[i + 1]) {
            case "x":
              i += 3;
              break;
            case "u":
              i += 5;
              break;
            case "U":
              i += 9;
              break;
            default:
              i += 1;
          }
          escEnd = i;
        }
        if (ch === "\n") {
          if (mode === FOLD_BLOCK)
            i = consumeMoreIndentedLines(text2, i, indent.length);
          end2 = i + indent.length + endStep;
          split = void 0;
        } else {
          if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
            const next = text2[i + 1];
            if (next && next !== " " && next !== "\n" && next !== "	")
              split = i;
          }
          if (i >= end2) {
            if (split) {
              folds.push(split);
              end2 = split + endStep;
              split = void 0;
            } else if (mode === FOLD_QUOTED) {
              while (prev === " " || prev === "	") {
                prev = ch;
                ch = text2[i += 1];
                overflow = true;
              }
              const j = i > escEnd + 1 ? i - 2 : escStart - 1;
              if (escapedFolds[j])
                return text2;
              folds.push(j);
              escapedFolds[j] = true;
              end2 = j + endStep;
              split = void 0;
            } else {
              overflow = true;
            }
          }
        }
        prev = ch;
      }
      if (overflow && onOverflow)
        onOverflow();
      if (folds.length === 0)
        return text2;
      if (onFold)
        onFold();
      let res = text2.slice(0, folds[0]);
      for (let i2 = 0; i2 < folds.length; ++i2) {
        const fold = folds[i2];
        const end3 = folds[i2 + 1] || text2.length;
        if (fold === 0)
          res = `
${indent}${text2.slice(0, end3)}`;
        else {
          if (mode === FOLD_QUOTED && escapedFolds[fold])
            res += `${text2[fold]}\\`;
          res += `
${indent}${text2.slice(fold + 1, end3)}`;
        }
      }
      return res;
    }
    function consumeMoreIndentedLines(text2, i, indent) {
      let end2 = i;
      let start2 = i + 1;
      let ch = text2[start2];
      while (ch === " " || ch === "	") {
        if (i < start2 + indent) {
          ch = text2[++i];
        } else {
          do {
            ch = text2[++i];
          } while (ch && ch !== "\n");
          end2 = i;
          start2 = i + 1;
          ch = text2[start2];
        }
      }
      return end2;
    }
    exports2.FOLD_BLOCK = FOLD_BLOCK;
    exports2.FOLD_FLOW = FOLD_FLOW;
    exports2.FOLD_QUOTED = FOLD_QUOTED;
    exports2.foldFlowLines = foldFlowLines;
  }
});

// node_modules/yaml/dist/stringify/stringifyString.js
var require_stringifyString = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyString.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    var foldFlowLines = require_foldFlowLines();
    var getFoldOptions = (ctx, isBlock) => ({
      indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
      lineWidth: ctx.options.lineWidth,
      minContentWidth: ctx.options.minContentWidth
    });
    var containsDocumentMarker = (str) => /^(%|---|\.\.\.)/m.test(str);
    function lineLengthOverLimit(str, lineWidth, indentLength) {
      if (!lineWidth || lineWidth < 0)
        return false;
      const limit = lineWidth - indentLength;
      const strLen = str.length;
      if (strLen <= limit)
        return false;
      for (let i = 0, start2 = 0; i < strLen; ++i) {
        if (str[i] === "\n") {
          if (i - start2 > limit)
            return true;
          start2 = i + 1;
          if (strLen - start2 <= limit)
            return false;
        }
      }
      return true;
    }
    function doubleQuotedString(value, ctx) {
      const json = JSON.stringify(value);
      if (ctx.options.doubleQuotedAsJSON)
        return json;
      const { implicitKey } = ctx;
      const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      let str = "";
      let start2 = 0;
      for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
        if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
          str += json.slice(start2, i) + "\\ ";
          i += 1;
          start2 = i;
          ch = "\\";
        }
        if (ch === "\\")
          switch (json[i + 1]) {
            case "u":
              {
                str += json.slice(start2, i);
                const code = json.substr(i + 2, 4);
                switch (code) {
                  case "0000":
                    str += "\\0";
                    break;
                  case "0007":
                    str += "\\a";
                    break;
                  case "000b":
                    str += "\\v";
                    break;
                  case "001b":
                    str += "\\e";
                    break;
                  case "0085":
                    str += "\\N";
                    break;
                  case "00a0":
                    str += "\\_";
                    break;
                  case "2028":
                    str += "\\L";
                    break;
                  case "2029":
                    str += "\\P";
                    break;
                  default:
                    if (code.substr(0, 2) === "00")
                      str += "\\x" + code.substr(2);
                    else
                      str += json.substr(i, 6);
                }
                i += 5;
                start2 = i + 1;
              }
              break;
            case "n":
              if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
                i += 1;
              } else {
                str += json.slice(start2, i) + "\n\n";
                while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
                  str += "\n";
                  i += 2;
                }
                str += indent;
                if (json[i + 2] === " ")
                  str += "\\";
                i += 1;
                start2 = i + 1;
              }
              break;
            default:
              i += 1;
          }
      }
      str = start2 ? str + json.slice(start2) : json;
      return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_QUOTED, getFoldOptions(ctx, false));
    }
    function singleQuotedString(value, ctx) {
      if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value))
        return doubleQuotedString(value, ctx);
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
      return ctx.implicitKey ? res : foldFlowLines.foldFlowLines(res, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function quotedString(value, ctx) {
      const { singleQuote } = ctx.options;
      let qs;
      if (singleQuote === false)
        qs = doubleQuotedString;
      else {
        const hasDouble = value.includes('"');
        const hasSingle = value.includes("'");
        if (hasDouble && !hasSingle)
          qs = singleQuotedString;
        else if (hasSingle && !hasDouble)
          qs = doubleQuotedString;
        else
          qs = singleQuote ? singleQuotedString : doubleQuotedString;
      }
      return qs(value, ctx);
    }
    var blockEndNewlines;
    try {
      blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
    } catch {
      blockEndNewlines = /\n+(?!\n|$)/g;
    }
    function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
      const { blockQuote, commentString, lineWidth } = ctx.options;
      if (!blockQuote || /\n[\t ]+$/.test(value)) {
        return quotedString(value, ctx);
      }
      const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
      const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.Scalar.BLOCK_FOLDED ? false : type === Scalar.Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
      if (!value)
        return literal ? "|\n" : ">\n";
      let chomp;
      let endStart;
      for (endStart = value.length; endStart > 0; --endStart) {
        const ch = value[endStart - 1];
        if (ch !== "\n" && ch !== "	" && ch !== " ")
          break;
      }
      let end2 = value.substring(endStart);
      const endNlPos = end2.indexOf("\n");
      if (endNlPos === -1) {
        chomp = "-";
      } else if (value === end2 || endNlPos !== end2.length - 1) {
        chomp = "+";
        if (onChompKeep)
          onChompKeep();
      } else {
        chomp = "";
      }
      if (end2) {
        value = value.slice(0, -end2.length);
        if (end2[end2.length - 1] === "\n")
          end2 = end2.slice(0, -1);
        end2 = end2.replace(blockEndNewlines, `$&${indent}`);
      }
      let startWithSpace = false;
      let startEnd;
      let startNlPos = -1;
      for (startEnd = 0; startEnd < value.length; ++startEnd) {
        const ch = value[startEnd];
        if (ch === " ")
          startWithSpace = true;
        else if (ch === "\n")
          startNlPos = startEnd;
        else
          break;
      }
      let start2 = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
      if (start2) {
        value = value.substring(start2.length);
        start2 = start2.replace(/\n+/g, `$&${indent}`);
      }
      const indentSize = indent ? "2" : "1";
      let header = (startWithSpace ? indentSize : "") + chomp;
      if (comment) {
        header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
        if (onComment)
          onComment();
      }
      if (!literal) {
        const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
        let literalFallback = false;
        const foldOptions = getFoldOptions(ctx, true);
        if (blockQuote !== "folded" && type !== Scalar.Scalar.BLOCK_FOLDED) {
          foldOptions.onOverflow = () => {
            literalFallback = true;
          };
        }
        const body = foldFlowLines.foldFlowLines(`${start2}${foldedValue}${end2}`, indent, foldFlowLines.FOLD_BLOCK, foldOptions);
        if (!literalFallback)
          return `>${header}
${indent}${body}`;
      }
      value = value.replace(/\n+/g, `$&${indent}`);
      return `|${header}
${indent}${start2}${value}${end2}`;
    }
    function plainString(item, ctx, onComment, onChompKeep) {
      const { type, value } = item;
      const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
      if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) {
        return quotedString(value, ctx);
      }
      if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
        return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
      }
      if (!implicitKey && !inFlow && type !== Scalar.Scalar.PLAIN && value.includes("\n")) {
        return blockString(item, ctx, onComment, onChompKeep);
      }
      if (containsDocumentMarker(value)) {
        if (indent === "") {
          ctx.forceBlockIndent = true;
          return blockString(item, ctx, onComment, onChompKeep);
        } else if (implicitKey && indent === indentStep) {
          return quotedString(value, ctx);
        }
      }
      const str = value.replace(/\n+/g, `$&
${indent}`);
      if (actualString) {
        const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str);
        const { compat, tags } = ctx.doc.schema;
        if (tags.some(test) || compat?.some(test))
          return quotedString(value, ctx);
      }
      return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function stringifyString(item, ctx, onComment, onChompKeep) {
      const { implicitKey, inFlow } = ctx;
      const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
      let { type } = item;
      if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
        if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
          type = Scalar.Scalar.QUOTE_DOUBLE;
      }
      const _stringify = (_type) => {
        switch (_type) {
          case Scalar.Scalar.BLOCK_FOLDED:
          case Scalar.Scalar.BLOCK_LITERAL:
            return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
          case Scalar.Scalar.QUOTE_DOUBLE:
            return doubleQuotedString(ss.value, ctx);
          case Scalar.Scalar.QUOTE_SINGLE:
            return singleQuotedString(ss.value, ctx);
          case Scalar.Scalar.PLAIN:
            return plainString(ss, ctx, onComment, onChompKeep);
          default:
            return null;
        }
      };
      let res = _stringify(type);
      if (res === null) {
        const { defaultKeyType, defaultStringType } = ctx.options;
        const t = implicitKey && defaultKeyType || defaultStringType;
        res = _stringify(t);
        if (res === null)
          throw new Error(`Unsupported default string type ${t}`);
      }
      return res;
    }
    exports2.stringifyString = stringifyString;
  }
});

// node_modules/yaml/dist/stringify/stringify.js
var require_stringify = __commonJS({
  "node_modules/yaml/dist/stringify/stringify.js"(exports2) {
    "use strict";
    var anchors = require_anchors();
    var identity = require_identity();
    var stringifyComment = require_stringifyComment();
    var stringifyString = require_stringifyString();
    function createStringifyContext(doc, options) {
      const opt = Object.assign({
        blockQuote: true,
        commentString: stringifyComment.stringifyComment,
        defaultKeyType: null,
        defaultStringType: "PLAIN",
        directives: null,
        doubleQuotedAsJSON: false,
        doubleQuotedMinMultiLineLength: 40,
        falseStr: "false",
        flowCollectionPadding: true,
        indentSeq: true,
        lineWidth: 80,
        minContentWidth: 20,
        nullStr: "null",
        simpleKeys: false,
        singleQuote: null,
        trailingComma: false,
        trueStr: "true",
        verifyAliasOrder: true
      }, doc.schema.toStringOptions, options);
      let inFlow;
      switch (opt.collectionStyle) {
        case "block":
          inFlow = false;
          break;
        case "flow":
          inFlow = true;
          break;
        default:
          inFlow = null;
      }
      return {
        anchors: /* @__PURE__ */ new Set(),
        doc,
        flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
        indent: "",
        indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
        inFlow,
        options: opt
      };
    }
    function getTagObject(tags, item) {
      if (item.tag) {
        const match = tags.filter((t) => t.tag === item.tag);
        if (match.length > 0)
          return match.find((t) => t.format === item.format) ?? match[0];
      }
      let tagObj = void 0;
      let obj;
      if (identity.isScalar(item)) {
        obj = item.value;
        let match = tags.filter((t) => t.identify?.(obj));
        if (match.length > 1) {
          const testMatch = match.filter((t) => t.test);
          if (testMatch.length > 0)
            match = testMatch;
        }
        tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
      } else {
        obj = item;
        tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
      }
      if (!tagObj) {
        const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
        throw new Error(`Tag not resolved for ${name} value`);
      }
      return tagObj;
    }
    function stringifyProps(node, tagObj, { anchors: anchors$1, doc }) {
      if (!doc.directives)
        return "";
      const props = [];
      const anchor = (identity.isScalar(node) || identity.isCollection(node)) && node.anchor;
      if (anchor && anchors.anchorIsValid(anchor)) {
        anchors$1.add(anchor);
        props.push(`&${anchor}`);
      }
      const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
      if (tag)
        props.push(doc.directives.tagString(tag));
      return props.join(" ");
    }
    function stringify3(item, ctx, onComment, onChompKeep) {
      if (identity.isPair(item))
        return item.toString(ctx, onComment, onChompKeep);
      if (identity.isAlias(item)) {
        if (ctx.doc.directives)
          return item.toString(ctx);
        if (ctx.resolvedAliases?.has(item)) {
          throw new TypeError(`Cannot stringify circular structure without alias nodes`);
        } else {
          if (ctx.resolvedAliases)
            ctx.resolvedAliases.add(item);
          else
            ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
          item = item.resolve(ctx.doc);
        }
      }
      let tagObj = void 0;
      const node = identity.isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
      tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
      const props = stringifyProps(node, tagObj, ctx);
      if (props.length > 0)
        ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
      const str = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : identity.isScalar(node) ? stringifyString.stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
      if (!props)
        return str;
      return identity.isScalar(node) || str[0] === "{" || str[0] === "[" ? `${props} ${str}` : `${props}
${ctx.indent}${str}`;
    }
    exports2.createStringifyContext = createStringifyContext;
    exports2.stringify = stringify3;
  }
});

// node_modules/yaml/dist/stringify/stringifyPair.js
var require_stringifyPair = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyPair.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var stringify3 = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyPair({ key: key2, value }, ctx, onComment, onChompKeep) {
      const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
      let keyComment = identity.isNode(key2) && key2.comment || null;
      if (simpleKeys) {
        if (keyComment) {
          throw new Error("With simple keys, key nodes cannot have comments");
        }
        if (identity.isCollection(key2) || !identity.isNode(key2) && typeof key2 === "object") {
          const msg = "With simple keys, collection cannot be used as a key value";
          throw new Error(msg);
        }
      }
      let explicitKey = !simpleKeys && (!key2 || keyComment && value == null && !ctx.inFlow || identity.isCollection(key2) || (identity.isScalar(key2) ? key2.type === Scalar.Scalar.BLOCK_FOLDED || key2.type === Scalar.Scalar.BLOCK_LITERAL : typeof key2 === "object"));
      ctx = Object.assign({}, ctx, {
        allNullValues: false,
        implicitKey: !explicitKey && (simpleKeys || !allNullValues),
        indent: indent + indentStep
      });
      let keyCommentDone = false;
      let chompKeep = false;
      let str = stringify3.stringify(key2, ctx, () => keyCommentDone = true, () => chompKeep = true);
      if (!explicitKey && !ctx.inFlow && str.length > 1024) {
        if (simpleKeys)
          throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
        explicitKey = true;
      }
      if (ctx.inFlow) {
        if (allNullValues || value == null) {
          if (keyCommentDone && onComment)
            onComment();
          return str === "" ? "?" : explicitKey ? `? ${str}` : str;
        }
      } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
        str = `? ${str}`;
        if (keyComment && !keyCommentDone) {
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
        } else if (chompKeep && onChompKeep)
          onChompKeep();
        return str;
      }
      if (keyCommentDone)
        keyComment = null;
      if (explicitKey) {
        if (keyComment)
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
        str = `? ${str}
${indent}:`;
      } else {
        str = `${str}:`;
        if (keyComment)
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
      }
      let vsb, vcb, valueComment;
      if (identity.isNode(value)) {
        vsb = !!value.spaceBefore;
        vcb = value.commentBefore;
        valueComment = value.comment;
      } else {
        vsb = false;
        vcb = null;
        valueComment = null;
        if (value && typeof value === "object")
          value = doc.createNode(value);
      }
      ctx.implicitKey = false;
      if (!explicitKey && !keyComment && identity.isScalar(value))
        ctx.indentAtStart = str.length + 1;
      chompKeep = false;
      if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && identity.isSeq(value) && !value.flow && !value.tag && !value.anchor) {
        ctx.indent = ctx.indent.substring(2);
      }
      let valueCommentDone = false;
      const valueStr = stringify3.stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
      let ws = " ";
      if (keyComment || vsb || vcb) {
        ws = vsb ? "\n" : "";
        if (vcb) {
          const cs = commentString(vcb);
          ws += `
${stringifyComment.indentComment(cs, ctx.indent)}`;
        }
        if (valueStr === "" && !ctx.inFlow) {
          if (ws === "\n" && valueComment)
            ws = "\n\n";
        } else {
          ws += `
${ctx.indent}`;
        }
      } else if (!explicitKey && identity.isCollection(value)) {
        const vs0 = valueStr[0];
        const nl0 = valueStr.indexOf("\n");
        const hasNewline = nl0 !== -1;
        const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
        if (hasNewline || !flow) {
          let hasPropsLine = false;
          if (hasNewline && (vs0 === "&" || vs0 === "!")) {
            let sp0 = valueStr.indexOf(" ");
            if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
              sp0 = valueStr.indexOf(" ", sp0 + 1);
            }
            if (sp0 === -1 || nl0 < sp0)
              hasPropsLine = true;
          }
          if (!hasPropsLine)
            ws = `
${ctx.indent}`;
        }
      } else if (valueStr === "" || valueStr[0] === "\n") {
        ws = "";
      }
      str += ws + valueStr;
      if (ctx.inFlow) {
        if (valueCommentDone && onComment)
          onComment();
      } else if (valueComment && !valueCommentDone) {
        str += stringifyComment.lineComment(str, ctx.indent, commentString(valueComment));
      } else if (chompKeep && onChompKeep) {
        onChompKeep();
      }
      return str;
    }
    exports2.stringifyPair = stringifyPair;
  }
});

// node_modules/yaml/dist/log.js
var require_log = __commonJS({
  "node_modules/yaml/dist/log.js"(exports2) {
    "use strict";
    var node_process = require("process");
    function debug(logLevel, ...messages) {
      if (logLevel === "debug")
        console.log(...messages);
    }
    function warn(logLevel, warning) {
      if (logLevel === "debug" || logLevel === "warn") {
        if (typeof node_process.emitWarning === "function")
          node_process.emitWarning(warning);
        else
          console.warn(warning);
      }
    }
    exports2.debug = debug;
    exports2.warn = warn;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/merge.js
var require_merge = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/merge.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var MERGE_KEY = "<<";
    var merge = {
      identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
      default: "key",
      tag: "tag:yaml.org,2002:merge",
      test: /^<<$/,
      resolve: () => Object.assign(new Scalar.Scalar(Symbol(MERGE_KEY)), {
        addToJSMap: addMergeToJSMap
      }),
      stringify: () => MERGE_KEY
    };
    var isMergeKey = (ctx, key2) => (merge.identify(key2) || identity.isScalar(key2) && (!key2.type || key2.type === Scalar.Scalar.PLAIN) && merge.identify(key2.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge.tag && tag.default);
    function addMergeToJSMap(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (identity.isSeq(source))
        for (const it of source.items)
          mergeValue(ctx, map, it);
      else if (Array.isArray(source))
        for (const it of source)
          mergeValue(ctx, map, it);
      else
        mergeValue(ctx, map, source);
    }
    function mergeValue(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (!identity.isMap(source))
        throw new Error("Merge sources must be maps or map aliases");
      const srcMap = source.toJSON(null, ctx, Map);
      for (const [key2, value2] of srcMap) {
        if (map instanceof Map) {
          if (!map.has(key2))
            map.set(key2, value2);
        } else if (map instanceof Set) {
          map.add(key2);
        } else if (!Object.prototype.hasOwnProperty.call(map, key2)) {
          Object.defineProperty(map, key2, {
            value: value2,
            writable: true,
            enumerable: true,
            configurable: true
          });
        }
      }
      return map;
    }
    function resolveAliasValue(ctx, value) {
      return ctx && identity.isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
    }
    exports2.addMergeToJSMap = addMergeToJSMap;
    exports2.isMergeKey = isMergeKey;
    exports2.merge = merge;
  }
});

// node_modules/yaml/dist/nodes/addPairToJSMap.js
var require_addPairToJSMap = __commonJS({
  "node_modules/yaml/dist/nodes/addPairToJSMap.js"(exports2) {
    "use strict";
    var log = require_log();
    var merge = require_merge();
    var stringify3 = require_stringify();
    var identity = require_identity();
    var toJS = require_toJS();
    function addPairToJSMap(ctx, map, { key: key2, value }) {
      if (identity.isNode(key2) && key2.addToJSMap)
        key2.addToJSMap(ctx, map, value);
      else if (merge.isMergeKey(ctx, key2))
        merge.addMergeToJSMap(ctx, map, value);
      else {
        const jsKey = toJS.toJS(key2, "", ctx);
        if (map instanceof Map) {
          map.set(jsKey, toJS.toJS(value, jsKey, ctx));
        } else if (map instanceof Set) {
          map.add(jsKey);
        } else {
          const stringKey = stringifyKey(key2, jsKey, ctx);
          const jsValue = toJS.toJS(value, stringKey, ctx);
          if (stringKey in map)
            Object.defineProperty(map, stringKey, {
              value: jsValue,
              writable: true,
              enumerable: true,
              configurable: true
            });
          else
            map[stringKey] = jsValue;
        }
      }
      return map;
    }
    function stringifyKey(key2, jsKey, ctx) {
      if (jsKey === null)
        return "";
      if (typeof jsKey !== "object")
        return String(jsKey);
      if (identity.isNode(key2) && ctx?.doc) {
        const strCtx = stringify3.createStringifyContext(ctx.doc, {});
        strCtx.anchors = /* @__PURE__ */ new Set();
        for (const node of ctx.anchors.keys())
          strCtx.anchors.add(node.anchor);
        strCtx.inFlow = true;
        strCtx.inStringifyKey = true;
        const strKey = key2.toString(strCtx);
        if (!ctx.mapKeyWarned) {
          let jsonStr = JSON.stringify(strKey);
          if (jsonStr.length > 40)
            jsonStr = jsonStr.substring(0, 36) + '..."';
          log.warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
          ctx.mapKeyWarned = true;
        }
        return strKey;
      }
      return JSON.stringify(jsKey);
    }
    exports2.addPairToJSMap = addPairToJSMap;
  }
});

// node_modules/yaml/dist/nodes/Pair.js
var require_Pair = __commonJS({
  "node_modules/yaml/dist/nodes/Pair.js"(exports2) {
    "use strict";
    var createNode = require_createNode();
    var stringifyPair = require_stringifyPair();
    var addPairToJSMap = require_addPairToJSMap();
    var identity = require_identity();
    function createPair(key2, value, ctx) {
      const k = createNode.createNode(key2, void 0, ctx);
      const v = createNode.createNode(value, void 0, ctx);
      return new Pair(k, v);
    }
    var Pair = class _Pair {
      constructor(key2, value = null) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.PAIR });
        this.key = key2;
        this.value = value;
      }
      clone(schema) {
        let { key: key2, value } = this;
        if (identity.isNode(key2))
          key2 = key2.clone(schema);
        if (identity.isNode(value))
          value = value.clone(schema);
        return new _Pair(key2, value);
      }
      toJSON(_, ctx) {
        const pair = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        return addPairToJSMap.addPairToJSMap(ctx, pair, this);
      }
      toString(ctx, onComment, onChompKeep) {
        return ctx?.doc ? stringifyPair.stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
      }
    };
    exports2.Pair = Pair;
    exports2.createPair = createPair;
  }
});

// node_modules/yaml/dist/stringify/stringifyCollection.js
var require_stringifyCollection = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyCollection.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var stringify3 = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyCollection(collection, ctx, options) {
      const flow = ctx.inFlow ?? collection.flow;
      const stringify4 = flow ? stringifyFlowCollection : stringifyBlockCollection;
      return stringify4(collection, ctx, options);
    }
    function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
      const { indent, options: { commentString } } = ctx;
      const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
      let chompKeep = false;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment2 = null;
        if (identity.isNode(item)) {
          if (!chompKeep && item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
          if (item.comment)
            comment2 = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (!chompKeep && ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
          }
        }
        chompKeep = false;
        let str2 = stringify3.stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
        if (comment2)
          str2 += stringifyComment.lineComment(str2, itemIndent, commentString(comment2));
        if (chompKeep && comment2)
          chompKeep = false;
        lines.push(blockItemPrefix + str2);
      }
      let str;
      if (lines.length === 0) {
        str = flowChars.start + flowChars.end;
      } else {
        str = lines[0];
        for (let i = 1; i < lines.length; ++i) {
          const line = lines[i];
          str += line ? `
${indent}${line}` : "\n";
        }
      }
      if (comment) {
        str += "\n" + stringifyComment.indentComment(commentString(comment), indent);
        if (onComment)
          onComment();
      } else if (chompKeep && onChompKeep)
        onChompKeep();
      return str;
    }
    function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
      const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
      itemIndent += indentStep;
      const itemCtx = Object.assign({}, ctx, {
        indent: itemIndent,
        inFlow: true,
        type: null
      });
      let reqNewline = false;
      let linesAtValue = 0;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment = null;
        if (identity.isNode(item)) {
          if (item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, false);
          if (item.comment)
            comment = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, false);
            if (ik.comment)
              reqNewline = true;
          }
          const iv = identity.isNode(item.value) ? item.value : null;
          if (iv) {
            if (iv.comment)
              comment = iv.comment;
            if (iv.commentBefore)
              reqNewline = true;
          } else if (item.value == null && ik?.comment) {
            comment = ik.comment;
          }
        }
        if (comment)
          reqNewline = true;
        let str = stringify3.stringify(item, itemCtx, () => comment = null);
        reqNewline || (reqNewline = lines.length > linesAtValue || str.includes("\n"));
        if (i < items.length - 1) {
          str += ",";
        } else if (ctx.options.trailingComma) {
          if (ctx.options.lineWidth > 0) {
            reqNewline || (reqNewline = lines.reduce((sum, line) => sum + line.length + 2, 2) + (str.length + 2) > ctx.options.lineWidth);
          }
          if (reqNewline) {
            str += ",";
          }
        }
        if (comment)
          str += stringifyComment.lineComment(str, itemIndent, commentString(comment));
        lines.push(str);
        linesAtValue = lines.length;
      }
      const { start: start2, end: end2 } = flowChars;
      if (lines.length === 0) {
        return start2 + end2;
      } else {
        if (!reqNewline) {
          const len = lines.reduce((sum, line) => sum + line.length + 2, 2);
          reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
        }
        if (reqNewline) {
          let str = start2;
          for (const line of lines)
            str += line ? `
${indentStep}${indent}${line}` : "\n";
          return `${str}
${indent}${end2}`;
        } else {
          return `${start2}${fcPadding}${lines.join(" ")}${fcPadding}${end2}`;
        }
      }
    }
    function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
      if (comment && chompKeep)
        comment = comment.replace(/^\n+/, "");
      if (comment) {
        const ic = stringifyComment.indentComment(commentString(comment), indent);
        lines.push(ic.trimStart());
      }
    }
    exports2.stringifyCollection = stringifyCollection;
  }
});

// node_modules/yaml/dist/nodes/YAMLMap.js
var require_YAMLMap = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLMap.js"(exports2) {
    "use strict";
    var stringifyCollection = require_stringifyCollection();
    var addPairToJSMap = require_addPairToJSMap();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    function findPair(items, key2) {
      const k = identity.isScalar(key2) ? key2.value : key2;
      for (const it of items) {
        if (identity.isPair(it)) {
          if (it.key === key2 || it.key === k)
            return it;
          if (identity.isScalar(it.key) && it.key.value === k)
            return it;
        }
      }
      return void 0;
    }
    var YAMLMap = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:map";
      }
      constructor(schema) {
        super(identity.MAP, schema);
        this.items = [];
      }
      /**
       * A generic collection parsing method that can be extended
       * to other node classes that inherit from YAMLMap
       */
      static from(schema, obj, ctx) {
        const { keepUndefined, replacer } = ctx;
        const map = new this(schema);
        const add = (key2, value) => {
          if (typeof replacer === "function")
            value = replacer.call(obj, key2, value);
          else if (Array.isArray(replacer) && !replacer.includes(key2))
            return;
          if (value !== void 0 || keepUndefined)
            map.items.push(Pair.createPair(key2, value, ctx));
        };
        if (obj instanceof Map) {
          for (const [key2, value] of obj)
            add(key2, value);
        } else if (obj && typeof obj === "object") {
          for (const key2 of Object.keys(obj))
            add(key2, obj[key2]);
        }
        if (typeof schema.sortMapEntries === "function") {
          map.items.sort(schema.sortMapEntries);
        }
        return map;
      }
      /**
       * Adds a value to the collection.
       *
       * @param overwrite - If not set `true`, using a key that is already in the
       *   collection will throw. Otherwise, overwrites the previous value.
       */
      add(pair, overwrite) {
        let _pair;
        if (identity.isPair(pair))
          _pair = pair;
        else if (!pair || typeof pair !== "object" || !("key" in pair)) {
          _pair = new Pair.Pair(pair, pair?.value);
        } else
          _pair = new Pair.Pair(pair.key, pair.value);
        const prev = findPair(this.items, _pair.key);
        const sortEntries = this.schema?.sortMapEntries;
        if (prev) {
          if (!overwrite)
            throw new Error(`Key ${_pair.key} already set`);
          if (identity.isScalar(prev.value) && Scalar.isScalarValue(_pair.value))
            prev.value.value = _pair.value;
          else
            prev.value = _pair.value;
        } else if (sortEntries) {
          const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
          if (i === -1)
            this.items.push(_pair);
          else
            this.items.splice(i, 0, _pair);
        } else {
          this.items.push(_pair);
        }
      }
      delete(key2) {
        const it = findPair(this.items, key2);
        if (!it)
          return false;
        const del = this.items.splice(this.items.indexOf(it), 1);
        return del.length > 0;
      }
      get(key2, keepScalar) {
        const it = findPair(this.items, key2);
        const node = it?.value;
        return (!keepScalar && identity.isScalar(node) ? node.value : node) ?? void 0;
      }
      has(key2) {
        return !!findPair(this.items, key2);
      }
      set(key2, value) {
        this.add(new Pair.Pair(key2, value), true);
      }
      /**
       * @param ctx - Conversion context, originally set in Document#toJS()
       * @param {Class} Type - If set, forces the returned collection type
       * @returns Instance of Type, Map, or Object
       */
      toJSON(_, ctx, Type) {
        const map = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const item of this.items)
          addPairToJSMap.addPairToJSMap(ctx, map, item);
        return map;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        for (const item of this.items) {
          if (!identity.isPair(item))
            throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
        }
        if (!ctx.allNullValues && this.hasAllNullValues(false))
          ctx = Object.assign({}, ctx, { allNullValues: true });
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "",
          flowChars: { start: "{", end: "}" },
          itemIndent: ctx.indent || "",
          onChompKeep,
          onComment
        });
      }
    };
    exports2.YAMLMap = YAMLMap;
    exports2.findPair = findPair;
  }
});

// node_modules/yaml/dist/schema/common/map.js
var require_map = __commonJS({
  "node_modules/yaml/dist/schema/common/map.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var YAMLMap = require_YAMLMap();
    var map = {
      collection: "map",
      default: true,
      nodeClass: YAMLMap.YAMLMap,
      tag: "tag:yaml.org,2002:map",
      resolve(map2, onError) {
        if (!identity.isMap(map2))
          onError("Expected a mapping for this tag");
        return map2;
      },
      createNode: (schema, obj, ctx) => YAMLMap.YAMLMap.from(schema, obj, ctx)
    };
    exports2.map = map;
  }
});

// node_modules/yaml/dist/nodes/YAMLSeq.js
var require_YAMLSeq = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLSeq.js"(exports2) {
    "use strict";
    var createNode = require_createNode();
    var stringifyCollection = require_stringifyCollection();
    var Collection = require_Collection();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var toJS = require_toJS();
    var YAMLSeq = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:seq";
      }
      constructor(schema) {
        super(identity.SEQ, schema);
        this.items = [];
      }
      add(value) {
        this.items.push(value);
      }
      /**
       * Removes a value from the collection.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       *
       * @returns `true` if the item was found and removed.
       */
      delete(key2) {
        const idx = asItemIndex(key2);
        if (typeof idx !== "number")
          return false;
        const del = this.items.splice(idx, 1);
        return del.length > 0;
      }
      get(key2, keepScalar) {
        const idx = asItemIndex(key2);
        if (typeof idx !== "number")
          return void 0;
        const it = this.items[idx];
        return !keepScalar && identity.isScalar(it) ? it.value : it;
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       */
      has(key2) {
        const idx = asItemIndex(key2);
        return typeof idx === "number" && idx < this.items.length;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       *
       * If `key` does not contain a representation of an integer, this will throw.
       * It may be wrapped in a `Scalar`.
       */
      set(key2, value) {
        const idx = asItemIndex(key2);
        if (typeof idx !== "number")
          throw new Error(`Expected a valid index, not ${key2}.`);
        const prev = this.items[idx];
        if (identity.isScalar(prev) && Scalar.isScalarValue(value))
          prev.value = value;
        else
          this.items[idx] = value;
      }
      toJSON(_, ctx) {
        const seq = [];
        if (ctx?.onCreate)
          ctx.onCreate(seq);
        let i = 0;
        for (const item of this.items)
          seq.push(toJS.toJS(item, String(i++), ctx));
        return seq;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "- ",
          flowChars: { start: "[", end: "]" },
          itemIndent: (ctx.indent || "") + "  ",
          onChompKeep,
          onComment
        });
      }
      static from(schema, obj, ctx) {
        const { replacer } = ctx;
        const seq = new this(schema);
        if (obj && Symbol.iterator in Object(obj)) {
          let i = 0;
          for (let it of obj) {
            if (typeof replacer === "function") {
              const key2 = obj instanceof Set ? it : String(i++);
              it = replacer.call(obj, key2, it);
            }
            seq.items.push(createNode.createNode(it, void 0, ctx));
          }
        }
        return seq;
      }
    };
    function asItemIndex(key2) {
      let idx = identity.isScalar(key2) ? key2.value : key2;
      if (idx && typeof idx === "string")
        idx = Number(idx);
      return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
    }
    exports2.YAMLSeq = YAMLSeq;
  }
});

// node_modules/yaml/dist/schema/common/seq.js
var require_seq = __commonJS({
  "node_modules/yaml/dist/schema/common/seq.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var YAMLSeq = require_YAMLSeq();
    var seq = {
      collection: "seq",
      default: true,
      nodeClass: YAMLSeq.YAMLSeq,
      tag: "tag:yaml.org,2002:seq",
      resolve(seq2, onError) {
        if (!identity.isSeq(seq2))
          onError("Expected a sequence for this tag");
        return seq2;
      },
      createNode: (schema, obj, ctx) => YAMLSeq.YAMLSeq.from(schema, obj, ctx)
    };
    exports2.seq = seq;
  }
});

// node_modules/yaml/dist/schema/common/string.js
var require_string = __commonJS({
  "node_modules/yaml/dist/schema/common/string.js"(exports2) {
    "use strict";
    var stringifyString = require_stringifyString();
    var string = {
      identify: (value) => typeof value === "string",
      default: true,
      tag: "tag:yaml.org,2002:str",
      resolve: (str) => str,
      stringify(item, ctx, onComment, onChompKeep) {
        ctx = Object.assign({ actualString: true }, ctx);
        return stringifyString.stringifyString(item, ctx, onComment, onChompKeep);
      }
    };
    exports2.string = string;
  }
});

// node_modules/yaml/dist/schema/common/null.js
var require_null = __commonJS({
  "node_modules/yaml/dist/schema/common/null.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    var nullTag = {
      identify: (value) => value == null,
      createNode: () => new Scalar.Scalar(null),
      default: true,
      tag: "tag:yaml.org,2002:null",
      test: /^(?:~|[Nn]ull|NULL)?$/,
      resolve: () => new Scalar.Scalar(null),
      stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
    };
    exports2.nullTag = nullTag;
  }
});

// node_modules/yaml/dist/schema/core/bool.js
var require_bool = __commonJS({
  "node_modules/yaml/dist/schema/core/bool.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    var boolTag = {
      identify: (value) => typeof value === "boolean",
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
      resolve: (str) => new Scalar.Scalar(str[0] === "t" || str[0] === "T"),
      stringify({ source, value }, ctx) {
        if (source && boolTag.test.test(source)) {
          const sv = source[0] === "t" || source[0] === "T";
          if (value === sv)
            return source;
        }
        return value ? ctx.options.trueStr : ctx.options.falseStr;
      }
    };
    exports2.boolTag = boolTag;
  }
});

// node_modules/yaml/dist/stringify/stringifyNumber.js
var require_stringifyNumber = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyNumber.js"(exports2) {
    "use strict";
    function stringifyNumber({ format, minFractionDigits, tag, value }) {
      if (typeof value === "bigint")
        return String(value);
      const num = typeof value === "number" ? value : Number(value);
      if (!isFinite(num))
        return isNaN(num) ? ".nan" : num < 0 ? "-.inf" : ".inf";
      let n = Object.is(value, -0) ? "-0" : JSON.stringify(value);
      if (!format && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^-?\d/.test(n) && !n.includes("e")) {
        let i = n.indexOf(".");
        if (i < 0) {
          i = n.length;
          n += ".";
        }
        let d = minFractionDigits - (n.length - i - 1);
        while (d-- > 0)
          n += "0";
      }
      return n;
    }
    exports2.stringifyNumber = stringifyNumber;
  }
});

// node_modules/yaml/dist/schema/core/float.js
var require_float = __commonJS({
  "node_modules/yaml/dist/schema/core/float.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
      resolve: (str) => parseFloat(str),
      stringify(node) {
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
      resolve(str) {
        const node = new Scalar.Scalar(parseFloat(str));
        const dot = str.indexOf(".");
        if (dot !== -1 && str[str.length - 1] === "0")
          node.minFractionDigits = str.length - dot - 1;
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports2.float = float;
    exports2.floatExp = floatExp;
    exports2.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/core/int.js
var require_int = __commonJS({
  "node_modules/yaml/dist/schema/core/int.js"(exports2) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    var intResolve = (str, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str.substring(offset), radix);
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value) && value >= 0)
        return prefix + value.toString(radix);
      return stringifyNumber.stringifyNumber(node);
    }
    var intOct = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^0o[0-7]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 8, opt),
      stringify: (node) => intStringify(node, 8, "0o")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^0x[0-9a-fA-F]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports2.int = int;
    exports2.intHex = intHex;
    exports2.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/core/schema.js
var require_schema = __commonJS({
  "node_modules/yaml/dist/schema/core/schema.js"(exports2) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.boolTag,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float
    ];
    exports2.schema = schema;
  }
});

// node_modules/yaml/dist/schema/json/schema.js
var require_schema2 = __commonJS({
  "node_modules/yaml/dist/schema/json/schema.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    var map = require_map();
    var seq = require_seq();
    function intIdentify(value) {
      return typeof value === "bigint" || Number.isInteger(value);
    }
    var stringifyJSON = ({ value }) => JSON.stringify(value);
    var jsonScalars = [
      {
        identify: (value) => typeof value === "string",
        default: true,
        tag: "tag:yaml.org,2002:str",
        resolve: (str) => str,
        stringify: stringifyJSON
      },
      {
        identify: (value) => value == null,
        createNode: () => new Scalar.Scalar(null),
        default: true,
        tag: "tag:yaml.org,2002:null",
        test: /^null$/,
        resolve: () => null,
        stringify: stringifyJSON
      },
      {
        identify: (value) => typeof value === "boolean",
        default: true,
        tag: "tag:yaml.org,2002:bool",
        test: /^true$|^false$/,
        resolve: (str) => str === "true",
        stringify: stringifyJSON
      },
      {
        identify: intIdentify,
        default: true,
        tag: "tag:yaml.org,2002:int",
        test: /^-?(?:0|[1-9][0-9]*)$/,
        resolve: (str, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str, 10),
        stringify: ({ value }) => intIdentify(value) ? value.toString() : JSON.stringify(value)
      },
      {
        identify: (value) => typeof value === "number",
        default: true,
        tag: "tag:yaml.org,2002:float",
        test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
        resolve: (str) => parseFloat(str),
        stringify: stringifyJSON
      }
    ];
    var jsonError = {
      default: true,
      tag: "",
      test: /^/,
      resolve(str, onError) {
        onError(`Unresolved plain scalar ${JSON.stringify(str)}`);
        return str;
      }
    };
    var schema = [map.map, seq.seq].concat(jsonScalars, jsonError);
    exports2.schema = schema;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/binary.js
var require_binary = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/binary.js"(exports2) {
    "use strict";
    var node_buffer = require("buffer");
    var Scalar = require_Scalar();
    var stringifyString = require_stringifyString();
    var binary = {
      identify: (value) => value instanceof Uint8Array,
      // Buffer inherits from Uint8Array
      default: false,
      tag: "tag:yaml.org,2002:binary",
      /**
       * Returns a Buffer in node and an Uint8Array in browsers
       *
       * To use the resulting buffer as an image, you'll want to do something like:
       *
       *   const blob = new Blob([buffer], { type: 'image/jpeg' })
       *   document.querySelector('#photo').src = URL.createObjectURL(blob)
       */
      resolve(src, onError) {
        if (typeof node_buffer.Buffer === "function") {
          return node_buffer.Buffer.from(src, "base64");
        } else if (typeof atob === "function") {
          const str = atob(src.replace(/[\n\r]/g, ""));
          const buffer = new Uint8Array(str.length);
          for (let i = 0; i < str.length; ++i)
            buffer[i] = str.charCodeAt(i);
          return buffer;
        } else {
          onError("This environment does not support reading binary tags; either Buffer or atob is required");
          return src;
        }
      },
      stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
        if (!value)
          return "";
        const buf = value;
        let str;
        if (typeof node_buffer.Buffer === "function") {
          str = buf instanceof node_buffer.Buffer ? buf.toString("base64") : node_buffer.Buffer.from(buf.buffer).toString("base64");
        } else if (typeof btoa === "function") {
          let s = "";
          for (let i = 0; i < buf.length; ++i)
            s += String.fromCharCode(buf[i]);
          str = btoa(s);
        } else {
          throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
        }
        type ?? (type = Scalar.Scalar.BLOCK_LITERAL);
        if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
          const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
          const n = Math.ceil(str.length / lineWidth);
          const lines = new Array(n);
          for (let i = 0, o = 0; i < n; ++i, o += lineWidth) {
            lines[i] = str.substr(o, lineWidth);
          }
          str = lines.join(type === Scalar.Scalar.BLOCK_LITERAL ? "\n" : " ");
        }
        return stringifyString.stringifyString({ comment, type, value: str }, ctx, onComment, onChompKeep);
      }
    };
    exports2.binary = binary;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/pairs.js
var require_pairs = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/pairs.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLSeq = require_YAMLSeq();
    function resolvePairs(seq, onError) {
      if (identity.isSeq(seq)) {
        for (let i = 0; i < seq.items.length; ++i) {
          let item = seq.items[i];
          if (identity.isPair(item))
            continue;
          else if (identity.isMap(item)) {
            if (item.items.length > 1)
              onError("Each pair must have its own sequence indicator");
            const pair = item.items[0] || new Pair.Pair(new Scalar.Scalar(null));
            if (item.commentBefore)
              pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}
${pair.key.commentBefore}` : item.commentBefore;
            if (item.comment) {
              const cn = pair.value ?? pair.key;
              cn.comment = cn.comment ? `${item.comment}
${cn.comment}` : item.comment;
            }
            item = pair;
          }
          seq.items[i] = identity.isPair(item) ? item : new Pair.Pair(item);
        }
      } else
        onError("Expected a sequence for this tag");
      return seq;
    }
    function createPairs(schema, iterable, ctx) {
      const { replacer } = ctx;
      const pairs2 = new YAMLSeq.YAMLSeq(schema);
      pairs2.tag = "tag:yaml.org,2002:pairs";
      let i = 0;
      if (iterable && Symbol.iterator in Object(iterable))
        for (let it of iterable) {
          if (typeof replacer === "function")
            it = replacer.call(iterable, String(i++), it);
          let key2, value;
          if (Array.isArray(it)) {
            if (it.length === 2) {
              key2 = it[0];
              value = it[1];
            } else
              throw new TypeError(`Expected [key, value] tuple: ${it}`);
          } else if (it && it instanceof Object) {
            const keys = Object.keys(it);
            if (keys.length === 1) {
              key2 = keys[0];
              value = it[key2];
            } else {
              throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
            }
          } else {
            key2 = it;
          }
          pairs2.items.push(Pair.createPair(key2, value, ctx));
        }
      return pairs2;
    }
    var pairs = {
      collection: "seq",
      default: false,
      tag: "tag:yaml.org,2002:pairs",
      resolve: resolvePairs,
      createNode: createPairs
    };
    exports2.createPairs = createPairs;
    exports2.pairs = pairs;
    exports2.resolvePairs = resolvePairs;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/omap.js
var require_omap = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/omap.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var toJS = require_toJS();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var pairs = require_pairs();
    var YAMLOMap = class _YAMLOMap extends YAMLSeq.YAMLSeq {
      constructor() {
        super();
        this.add = YAMLMap.YAMLMap.prototype.add.bind(this);
        this.delete = YAMLMap.YAMLMap.prototype.delete.bind(this);
        this.get = YAMLMap.YAMLMap.prototype.get.bind(this);
        this.has = YAMLMap.YAMLMap.prototype.has.bind(this);
        this.set = YAMLMap.YAMLMap.prototype.set.bind(this);
        this.tag = _YAMLOMap.tag;
      }
      /**
       * If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
       * but TypeScript won't allow widening the signature of a child method.
       */
      toJSON(_, ctx) {
        if (!ctx)
          return super.toJSON(_);
        const map = /* @__PURE__ */ new Map();
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const pair of this.items) {
          let key2, value;
          if (identity.isPair(pair)) {
            key2 = toJS.toJS(pair.key, "", ctx);
            value = toJS.toJS(pair.value, key2, ctx);
          } else {
            key2 = toJS.toJS(pair, "", ctx);
          }
          if (map.has(key2))
            throw new Error("Ordered maps must not include duplicate keys");
          map.set(key2, value);
        }
        return map;
      }
      static from(schema, iterable, ctx) {
        const pairs$1 = pairs.createPairs(schema, iterable, ctx);
        const omap2 = new this();
        omap2.items = pairs$1.items;
        return omap2;
      }
    };
    YAMLOMap.tag = "tag:yaml.org,2002:omap";
    var omap = {
      collection: "seq",
      identify: (value) => value instanceof Map,
      nodeClass: YAMLOMap,
      default: false,
      tag: "tag:yaml.org,2002:omap",
      resolve(seq, onError) {
        const pairs$1 = pairs.resolvePairs(seq, onError);
        const seenKeys = [];
        for (const { key: key2 } of pairs$1.items) {
          if (identity.isScalar(key2)) {
            if (seenKeys.includes(key2.value)) {
              onError(`Ordered maps must not include duplicate keys: ${key2.value}`);
            } else {
              seenKeys.push(key2.value);
            }
          }
        }
        return Object.assign(new YAMLOMap(), pairs$1);
      },
      createNode: (schema, iterable, ctx) => YAMLOMap.from(schema, iterable, ctx)
    };
    exports2.YAMLOMap = YAMLOMap;
    exports2.omap = omap;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/bool.js
var require_bool2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/bool.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    function boolStringify({ value, source }, ctx) {
      const boolObj = value ? trueTag : falseTag;
      if (source && boolObj.test.test(source))
        return source;
      return value ? ctx.options.trueStr : ctx.options.falseStr;
    }
    var trueTag = {
      identify: (value) => value === true,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
      resolve: () => new Scalar.Scalar(true),
      stringify: boolStringify
    };
    var falseTag = {
      identify: (value) => value === false,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
      resolve: () => new Scalar.Scalar(false),
      stringify: boolStringify
    };
    exports2.falseTag = falseTag;
    exports2.trueTag = trueTag;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/float.js
var require_float2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/float.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
      resolve: (str) => parseFloat(str.replace(/_/g, "")),
      stringify(node) {
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
      resolve(str) {
        const node = new Scalar.Scalar(parseFloat(str.replace(/_/g, "")));
        const dot = str.indexOf(".");
        if (dot !== -1) {
          const f = str.substring(dot + 1).replace(/_/g, "");
          if (f[f.length - 1] === "0")
            node.minFractionDigits = f.length;
        }
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports2.float = float;
    exports2.floatExp = floatExp;
    exports2.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/int.js
var require_int2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/int.js"(exports2) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    function intResolve(str, offset, radix, { intAsBigInt }) {
      const sign = str[0];
      if (sign === "-" || sign === "+")
        offset += 1;
      str = str.substring(offset).replace(/_/g, "");
      if (intAsBigInt) {
        switch (radix) {
          case 2:
            str = `0b${str}`;
            break;
          case 8:
            str = `0o${str}`;
            break;
          case 16:
            str = `0x${str}`;
            break;
        }
        const n2 = BigInt(str);
        return sign === "-" ? BigInt(-1) * n2 : n2;
      }
      const n = parseInt(str, radix);
      return sign === "-" ? -1 * n : n;
    }
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value)) {
        const str = value.toString(radix);
        return value < 0 ? "-" + prefix + str.substr(1) : prefix + str;
      }
      return stringifyNumber.stringifyNumber(node);
    }
    var intBin = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "BIN",
      test: /^[-+]?0b[0-1_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 2, opt),
      stringify: (node) => intStringify(node, 2, "0b")
    };
    var intOct = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^[-+]?0[0-7_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 1, 8, opt),
      stringify: (node) => intStringify(node, 8, "0")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9][0-9_]*$/,
      resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^[-+]?0x[0-9a-fA-F_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports2.int = int;
    exports2.intBin = intBin;
    exports2.intHex = intHex;
    exports2.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/set.js
var require_set = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/set.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSet = class _YAMLSet extends YAMLMap.YAMLMap {
      constructor(schema) {
        super(schema);
        this.tag = _YAMLSet.tag;
      }
      add(key2) {
        let pair;
        if (identity.isPair(key2))
          pair = key2;
        else if (key2 && typeof key2 === "object" && "key" in key2 && "value" in key2 && key2.value === null)
          pair = new Pair.Pair(key2.key, null);
        else
          pair = new Pair.Pair(key2, null);
        const prev = YAMLMap.findPair(this.items, pair.key);
        if (!prev)
          this.items.push(pair);
      }
      /**
       * If `keepPair` is `true`, returns the Pair matching `key`.
       * Otherwise, returns the value of that Pair's key.
       */
      get(key2, keepPair) {
        const pair = YAMLMap.findPair(this.items, key2);
        return !keepPair && identity.isPair(pair) ? identity.isScalar(pair.key) ? pair.key.value : pair.key : pair;
      }
      set(key2, value) {
        if (typeof value !== "boolean")
          throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
        const prev = YAMLMap.findPair(this.items, key2);
        if (prev && !value) {
          this.items.splice(this.items.indexOf(prev), 1);
        } else if (!prev && value) {
          this.items.push(new Pair.Pair(key2));
        }
      }
      toJSON(_, ctx) {
        return super.toJSON(_, ctx, Set);
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        if (this.hasAllNullValues(true))
          return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
        else
          throw new Error("Set items must all have null values");
      }
      static from(schema, iterable, ctx) {
        const { replacer } = ctx;
        const set2 = new this(schema);
        if (iterable && Symbol.iterator in Object(iterable))
          for (let value of iterable) {
            if (typeof replacer === "function")
              value = replacer.call(iterable, value, value);
            set2.items.push(Pair.createPair(value, null, ctx));
          }
        return set2;
      }
    };
    YAMLSet.tag = "tag:yaml.org,2002:set";
    var set = {
      collection: "map",
      identify: (value) => value instanceof Set,
      nodeClass: YAMLSet,
      default: false,
      tag: "tag:yaml.org,2002:set",
      createNode: (schema, iterable, ctx) => YAMLSet.from(schema, iterable, ctx),
      resolve(map, onError) {
        if (identity.isMap(map)) {
          if (map.hasAllNullValues(true))
            return Object.assign(new YAMLSet(), map);
          else
            onError("Set items must all have null values");
        } else
          onError("Expected a mapping for this tag");
        return map;
      }
    };
    exports2.YAMLSet = YAMLSet;
    exports2.set = set;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/timestamp.js
var require_timestamp = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/timestamp.js"(exports2) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    function parseSexagesimal(str, asBigInt) {
      const sign = str[0];
      const parts = sign === "-" || sign === "+" ? str.substring(1) : str;
      const num = (n) => asBigInt ? BigInt(n) : Number(n);
      const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num(60) + num(p), num(0));
      return sign === "-" ? num(-1) * res : res;
    }
    function stringifySexagesimal(node) {
      let { value } = node;
      let num = (n) => n;
      if (typeof value === "bigint")
        num = (n) => BigInt(n);
      else if (isNaN(value) || !isFinite(value))
        return stringifyNumber.stringifyNumber(node);
      let sign = "";
      if (value < 0) {
        sign = "-";
        value *= num(-1);
      }
      const _60 = num(60);
      const parts = [value % _60];
      if (value < 60) {
        parts.unshift(0);
      } else {
        value = (value - parts[0]) / _60;
        parts.unshift(value % _60);
        if (value >= 60) {
          value = (value - parts[0]) / _60;
          parts.unshift(value);
        }
      }
      return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
    }
    var intTime = {
      identify: (value) => typeof value === "bigint" || Number.isInteger(value),
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
      resolve: (str, _onError, { intAsBigInt }) => parseSexagesimal(str, intAsBigInt),
      stringify: stringifySexagesimal
    };
    var floatTime = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
      resolve: (str) => parseSexagesimal(str, false),
      stringify: stringifySexagesimal
    };
    var timestamp = {
      identify: (value) => value instanceof Date,
      default: true,
      tag: "tag:yaml.org,2002:timestamp",
      // If the time zone is omitted, the timestamp is assumed to be specified in UTC. The time part
      // may be omitted altogether, resulting in a date format. In such a case, the time part is
      // assumed to be 00:00:00Z (start of day, UTC).
      test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
      resolve(str) {
        const match = str.match(timestamp.test);
        if (!match)
          throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
        const [, year, month, day2, hour, minute, second] = match.map(Number);
        const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
        let date = Date.UTC(year, month - 1, day2, hour || 0, minute || 0, second || 0, millisec);
        const tz = match[8];
        if (tz && tz !== "Z") {
          let d = parseSexagesimal(tz, false);
          if (Math.abs(d) < 30)
            d *= 60;
          date -= 6e4 * d;
        }
        return new Date(date);
      },
      stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
    };
    exports2.floatTime = floatTime;
    exports2.intTime = intTime;
    exports2.timestamp = timestamp;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/schema.js
var require_schema3 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/schema.js"(exports2) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var binary = require_binary();
    var bool = require_bool2();
    var float = require_float2();
    var int = require_int2();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var set = require_set();
    var timestamp = require_timestamp();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.trueTag,
      bool.falseTag,
      int.intBin,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float,
      binary.binary,
      merge.merge,
      omap.omap,
      pairs.pairs,
      set.set,
      timestamp.intTime,
      timestamp.floatTime,
      timestamp.timestamp
    ];
    exports2.schema = schema;
  }
});

// node_modules/yaml/dist/schema/tags.js
var require_tags = __commonJS({
  "node_modules/yaml/dist/schema/tags.js"(exports2) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = require_schema();
    var schema$1 = require_schema2();
    var binary = require_binary();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var schema$2 = require_schema3();
    var set = require_set();
    var timestamp = require_timestamp();
    var schemas = /* @__PURE__ */ new Map([
      ["core", schema.schema],
      ["failsafe", [map.map, seq.seq, string.string]],
      ["json", schema$1.schema],
      ["yaml11", schema$2.schema],
      ["yaml-1.1", schema$2.schema]
    ]);
    var tagsByName = {
      binary: binary.binary,
      bool: bool.boolTag,
      float: float.float,
      floatExp: float.floatExp,
      floatNaN: float.floatNaN,
      floatTime: timestamp.floatTime,
      int: int.int,
      intHex: int.intHex,
      intOct: int.intOct,
      intTime: timestamp.intTime,
      map: map.map,
      merge: merge.merge,
      null: _null.nullTag,
      omap: omap.omap,
      pairs: pairs.pairs,
      seq: seq.seq,
      set: set.set,
      timestamp: timestamp.timestamp
    };
    var coreKnownTags = {
      "tag:yaml.org,2002:binary": binary.binary,
      "tag:yaml.org,2002:merge": merge.merge,
      "tag:yaml.org,2002:omap": omap.omap,
      "tag:yaml.org,2002:pairs": pairs.pairs,
      "tag:yaml.org,2002:set": set.set,
      "tag:yaml.org,2002:timestamp": timestamp.timestamp
    };
    function getTags(customTags, schemaName, addMergeTag) {
      const schemaTags = schemas.get(schemaName);
      if (schemaTags && !customTags) {
        return addMergeTag && !schemaTags.includes(merge.merge) ? schemaTags.concat(merge.merge) : schemaTags.slice();
      }
      let tags = schemaTags;
      if (!tags) {
        if (Array.isArray(customTags))
          tags = [];
        else {
          const keys = Array.from(schemas.keys()).filter((key2) => key2 !== "yaml11").map((key2) => JSON.stringify(key2)).join(", ");
          throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
        }
      }
      if (Array.isArray(customTags)) {
        for (const tag of customTags)
          tags = tags.concat(tag);
      } else if (typeof customTags === "function") {
        tags = customTags(tags.slice());
      }
      if (addMergeTag)
        tags = tags.concat(merge.merge);
      return tags.reduce((tags2, tag) => {
        const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
        if (!tagObj) {
          const tagName = JSON.stringify(tag);
          const keys = Object.keys(tagsByName).map((key2) => JSON.stringify(key2)).join(", ");
          throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
        }
        if (!tags2.includes(tagObj))
          tags2.push(tagObj);
        return tags2;
      }, []);
    }
    exports2.coreKnownTags = coreKnownTags;
    exports2.getTags = getTags;
  }
});

// node_modules/yaml/dist/schema/Schema.js
var require_Schema = __commonJS({
  "node_modules/yaml/dist/schema/Schema.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var map = require_map();
    var seq = require_seq();
    var string = require_string();
    var tags = require_tags();
    var sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
    var Schema = class _Schema {
      constructor({ compat, customTags, merge, resolveKnownTags, schema, sortMapEntries, toStringDefaults }) {
        this.compat = Array.isArray(compat) ? tags.getTags(compat, "compat") : compat ? tags.getTags(null, compat) : null;
        this.name = typeof schema === "string" && schema || "core";
        this.knownTags = resolveKnownTags ? tags.coreKnownTags : {};
        this.tags = tags.getTags(customTags, this.name, merge);
        this.toStringOptions = toStringDefaults ?? null;
        Object.defineProperty(this, identity.MAP, { value: map.map });
        Object.defineProperty(this, identity.SCALAR, { value: string.string });
        Object.defineProperty(this, identity.SEQ, { value: seq.seq });
        this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
      }
      clone() {
        const copy = Object.create(_Schema.prototype, Object.getOwnPropertyDescriptors(this));
        copy.tags = this.tags.slice();
        return copy;
      }
    };
    exports2.Schema = Schema;
  }
});

// node_modules/yaml/dist/stringify/stringifyDocument.js
var require_stringifyDocument = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyDocument.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var stringify3 = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyDocument(doc, options) {
      const lines = [];
      let hasDirectives = options.directives === true;
      if (options.directives !== false && doc.directives) {
        const dir = doc.directives.toString(doc);
        if (dir) {
          lines.push(dir);
          hasDirectives = true;
        } else if (doc.directives.docStart)
          hasDirectives = true;
      }
      if (hasDirectives)
        lines.push("---");
      const ctx = stringify3.createStringifyContext(doc, options);
      const { commentString } = ctx.options;
      if (doc.commentBefore) {
        if (lines.length !== 1)
          lines.unshift("");
        const cs = commentString(doc.commentBefore);
        lines.unshift(stringifyComment.indentComment(cs, ""));
      }
      let chompKeep = false;
      let contentComment = null;
      if (doc.contents) {
        if (identity.isNode(doc.contents)) {
          if (doc.contents.spaceBefore && hasDirectives)
            lines.push("");
          if (doc.contents.commentBefore) {
            const cs = commentString(doc.contents.commentBefore);
            lines.push(stringifyComment.indentComment(cs, ""));
          }
          ctx.forceBlockIndent = !!doc.comment;
          contentComment = doc.contents.comment;
        }
        const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
        let body = stringify3.stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
        if (contentComment)
          body += stringifyComment.lineComment(body, "", commentString(contentComment));
        if ((body[0] === "|" || body[0] === ">") && lines[lines.length - 1] === "---") {
          lines[lines.length - 1] = `--- ${body}`;
        } else
          lines.push(body);
      } else {
        lines.push(stringify3.stringify(doc.contents, ctx));
      }
      if (doc.directives?.docEnd) {
        if (doc.comment) {
          const cs = commentString(doc.comment);
          if (cs.includes("\n")) {
            lines.push("...");
            lines.push(stringifyComment.indentComment(cs, ""));
          } else {
            lines.push(`... ${cs}`);
          }
        } else {
          lines.push("...");
        }
      } else {
        let dc = doc.comment;
        if (dc && chompKeep)
          dc = dc.replace(/^\n+/, "");
        if (dc) {
          if ((!chompKeep || contentComment) && lines[lines.length - 1] !== "")
            lines.push("");
          lines.push(stringifyComment.indentComment(commentString(dc), ""));
        }
      }
      return lines.join("\n") + "\n";
    }
    exports2.stringifyDocument = stringifyDocument;
  }
});

// node_modules/yaml/dist/doc/Document.js
var require_Document = __commonJS({
  "node_modules/yaml/dist/doc/Document.js"(exports2) {
    "use strict";
    var Alias = require_Alias();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var toJS = require_toJS();
    var Schema = require_Schema();
    var stringifyDocument = require_stringifyDocument();
    var anchors = require_anchors();
    var applyReviver = require_applyReviver();
    var createNode = require_createNode();
    var directives = require_directives();
    var Document = class _Document {
      constructor(value, replacer, options) {
        this.commentBefore = null;
        this.comment = null;
        this.errors = [];
        this.warnings = [];
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.DOC });
        let _replacer = null;
        if (typeof replacer === "function" || Array.isArray(replacer)) {
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const opt = Object.assign({
          intAsBigInt: false,
          keepSourceTokens: false,
          logLevel: "warn",
          prettyErrors: true,
          strict: true,
          stringKeys: false,
          uniqueKeys: true,
          version: "1.2"
        }, options);
        this.options = opt;
        let { version } = opt;
        if (options?._directives) {
          this.directives = options._directives.atDocument();
          if (this.directives.yaml.explicit)
            version = this.directives.yaml.version;
        } else
          this.directives = new directives.Directives({ version });
        this.setSchema(version, options);
        this.contents = value === void 0 ? null : this.createNode(value, _replacer, options);
      }
      /**
       * Create a deep copy of this Document and its contents.
       *
       * Custom Node values that inherit from `Object` still refer to their original instances.
       */
      clone() {
        const copy = Object.create(_Document.prototype, {
          [identity.NODE_TYPE]: { value: identity.DOC }
        });
        copy.commentBefore = this.commentBefore;
        copy.comment = this.comment;
        copy.errors = this.errors.slice();
        copy.warnings = this.warnings.slice();
        copy.options = Object.assign({}, this.options);
        if (this.directives)
          copy.directives = this.directives.clone();
        copy.schema = this.schema.clone();
        copy.contents = identity.isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** Adds a value to the document. */
      add(value) {
        if (assertCollection(this.contents))
          this.contents.add(value);
      }
      /** Adds a value to the document. */
      addIn(path, value) {
        if (assertCollection(this.contents))
          this.contents.addIn(path, value);
      }
      /**
       * Create a new `Alias` node, ensuring that the target `node` has the required anchor.
       *
       * If `node` already has an anchor, `name` is ignored.
       * Otherwise, the `node.anchor` value will be set to `name`,
       * or if an anchor with that name is already present in the document,
       * `name` will be used as a prefix for a new unique anchor.
       * If `name` is undefined, the generated anchor will use 'a' as a prefix.
       */
      createAlias(node, name) {
        if (!node.anchor) {
          const prev = anchors.anchorNames(this);
          node.anchor = // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          !name || prev.has(name) ? anchors.findNewAnchor(name || "a", prev) : name;
        }
        return new Alias.Alias(node.anchor);
      }
      createNode(value, replacer, options) {
        let _replacer = void 0;
        if (typeof replacer === "function") {
          value = replacer.call({ "": value }, "", value);
          _replacer = replacer;
        } else if (Array.isArray(replacer)) {
          const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
          const asStr = replacer.filter(keyToStr).map(String);
          if (asStr.length > 0)
            replacer = replacer.concat(asStr);
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag } = options ?? {};
        const { onAnchor, setAnchors, sourceObjects } = anchors.createNodeAnchors(
          this,
          // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          anchorPrefix || "a"
        );
        const ctx = {
          aliasDuplicateObjects: aliasDuplicateObjects ?? true,
          keepUndefined: keepUndefined ?? false,
          onAnchor,
          onTagObj,
          replacer: _replacer,
          schema: this.schema,
          sourceObjects
        };
        const node = createNode.createNode(value, tag, ctx);
        if (flow && identity.isCollection(node))
          node.flow = true;
        setAnchors();
        return node;
      }
      /**
       * Convert a key and a value into a `Pair` using the current schema,
       * recursively wrapping all values as `Scalar` or `Collection` nodes.
       */
      createPair(key2, value, options = {}) {
        const k = this.createNode(key2, null, options);
        const v = this.createNode(value, null, options);
        return new Pair.Pair(k, v);
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      delete(key2) {
        return assertCollection(this.contents) ? this.contents.delete(key2) : false;
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        if (Collection.isEmptyPath(path)) {
          if (this.contents == null)
            return false;
          this.contents = null;
          return true;
        }
        return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      get(key2, keepScalar) {
        return identity.isCollection(this.contents) ? this.contents.get(key2, keepScalar) : void 0;
      }
      /**
       * Returns item at `path`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        if (Collection.isEmptyPath(path))
          return !keepScalar && identity.isScalar(this.contents) ? this.contents.value : this.contents;
        return identity.isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : void 0;
      }
      /**
       * Checks if the document includes a value with the key `key`.
       */
      has(key2) {
        return identity.isCollection(this.contents) ? this.contents.has(key2) : false;
      }
      /**
       * Checks if the document includes a value at `path`.
       */
      hasIn(path) {
        if (Collection.isEmptyPath(path))
          return this.contents !== void 0;
        return identity.isCollection(this.contents) ? this.contents.hasIn(path) : false;
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      set(key2, value) {
        if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, [key2], value);
        } else if (assertCollection(this.contents)) {
          this.contents.set(key2, value);
        }
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        if (Collection.isEmptyPath(path)) {
          this.contents = value;
        } else if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, Array.from(path), value);
        } else if (assertCollection(this.contents)) {
          this.contents.setIn(path, value);
        }
      }
      /**
       * Change the YAML version and schema used by the document.
       * A `null` version disables support for directives, explicit tags, anchors, and aliases.
       * It also requires the `schema` option to be given as a `Schema` instance value.
       *
       * Overrides all previously set schema options.
       */
      setSchema(version, options = {}) {
        if (typeof version === "number")
          version = String(version);
        let opt;
        switch (version) {
          case "1.1":
            if (this.directives)
              this.directives.yaml.version = "1.1";
            else
              this.directives = new directives.Directives({ version: "1.1" });
            opt = { resolveKnownTags: false, schema: "yaml-1.1" };
            break;
          case "1.2":
          case "next":
            if (this.directives)
              this.directives.yaml.version = version;
            else
              this.directives = new directives.Directives({ version });
            opt = { resolveKnownTags: true, schema: "core" };
            break;
          case null:
            if (this.directives)
              delete this.directives;
            opt = null;
            break;
          default: {
            const sv = JSON.stringify(version);
            throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
          }
        }
        if (options.schema instanceof Object)
          this.schema = options.schema;
        else if (opt)
          this.schema = new Schema.Schema(Object.assign(opt, options));
        else
          throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
      }
      // json & jsonArg are only used from toJSON()
      toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc: this,
          keep: !json,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this.contents, jsonArg ?? "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
      /**
       * A JSON representation of the document `contents`.
       *
       * @param jsonArg Used by `JSON.stringify` to indicate the array index or
       *   property name.
       */
      toJSON(jsonArg, onAnchor) {
        return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
      }
      /** A YAML representation of the document. */
      toString(options = {}) {
        if (this.errors.length > 0)
          throw new Error("Document with errors cannot be stringified");
        if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
          const s = JSON.stringify(options.indent);
          throw new Error(`"indent" option must be a positive integer, not ${s}`);
        }
        return stringifyDocument.stringifyDocument(this, options);
      }
    };
    function assertCollection(contents) {
      if (identity.isCollection(contents))
        return true;
      throw new Error("Expected a YAML collection as document contents");
    }
    exports2.Document = Document;
  }
});

// node_modules/yaml/dist/errors.js
var require_errors = __commonJS({
  "node_modules/yaml/dist/errors.js"(exports2) {
    "use strict";
    var YAMLError = class extends Error {
      constructor(name, pos, code, message) {
        super();
        this.name = name;
        this.code = code;
        this.message = message;
        this.pos = pos;
      }
    };
    var YAMLParseError = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLParseError", pos, code, message);
      }
    };
    var YAMLWarning = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLWarning", pos, code, message);
      }
    };
    var prettifyError = (src, lc) => (error) => {
      if (error.pos[0] === -1)
        return;
      error.linePos = error.pos.map((pos) => lc.linePos(pos));
      const { line, col } = error.linePos[0];
      error.message += ` at line ${line}, column ${col}`;
      let ci = col - 1;
      let lineStr = src.substring(lc.lineStarts[line - 1], lc.lineStarts[line]).replace(/[\n\r]+$/, "");
      if (ci >= 60 && lineStr.length > 80) {
        const trimStart = Math.min(ci - 39, lineStr.length - 79);
        lineStr = "\u2026" + lineStr.substring(trimStart);
        ci -= trimStart - 1;
      }
      if (lineStr.length > 80)
        lineStr = lineStr.substring(0, 79) + "\u2026";
      if (line > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
        let prev = src.substring(lc.lineStarts[line - 2], lc.lineStarts[line - 1]);
        if (prev.length > 80)
          prev = prev.substring(0, 79) + "\u2026\n";
        lineStr = prev + lineStr;
      }
      if (/[^ ]/.test(lineStr)) {
        let count = 1;
        const end2 = error.linePos[1];
        if (end2?.line === line && end2.col > col) {
          count = Math.max(1, Math.min(end2.col - col, 80 - ci));
        }
        const pointer = " ".repeat(ci) + "^".repeat(count);
        error.message += `:

${lineStr}
${pointer}
`;
      }
    };
    exports2.YAMLError = YAMLError;
    exports2.YAMLParseError = YAMLParseError;
    exports2.YAMLWarning = YAMLWarning;
    exports2.prettifyError = prettifyError;
  }
});

// node_modules/yaml/dist/compose/resolve-props.js
var require_resolve_props = __commonJS({
  "node_modules/yaml/dist/compose/resolve-props.js"(exports2) {
    "use strict";
    function resolveProps(tokens2, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
      let spaceBefore = false;
      let atNewline = startOnNewline;
      let hasSpace = startOnNewline;
      let comment = "";
      let commentSep = "";
      let hasNewline = false;
      let reqSpace = false;
      let tab = null;
      let anchor = null;
      let tag = null;
      let newlineAfterProp = null;
      let comma = null;
      let found = null;
      let start2 = null;
      for (const token of tokens2) {
        if (reqSpace) {
          if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
            onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
          reqSpace = false;
        }
        if (tab) {
          if (atNewline && token.type !== "comment" && token.type !== "newline") {
            onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
          }
          tab = null;
        }
        switch (token.type) {
          case "space":
            if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) {
              tab = token;
            }
            hasSpace = true;
            break;
          case "comment": {
            if (!hasSpace)
              onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
            const cb = token.source.substring(1) || " ";
            if (!comment)
              comment = cb;
            else
              comment += commentSep + cb;
            commentSep = "";
            atNewline = false;
            break;
          }
          case "newline":
            if (atNewline) {
              if (comment)
                comment += token.source;
              else if (!found || indicator !== "seq-item-ind")
                spaceBefore = true;
            } else
              commentSep += token.source;
            atNewline = true;
            hasNewline = true;
            if (anchor || tag)
              newlineAfterProp = token;
            hasSpace = true;
            break;
          case "anchor":
            if (anchor)
              onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
            if (token.source.endsWith(":"))
              onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
            anchor = token;
            start2 ?? (start2 = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          case "tag": {
            if (tag)
              onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
            tag = token;
            start2 ?? (start2 = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          }
          case indicator:
            if (anchor || tag)
              onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
            if (found)
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
            found = token;
            atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
            hasSpace = false;
            break;
          case "comma":
            if (flow) {
              if (comma)
                onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
              comma = token;
              atNewline = false;
              hasSpace = false;
              break;
            }
          // else fallthrough
          default:
            onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
            atNewline = false;
            hasSpace = false;
        }
      }
      const last = tokens2[tokens2.length - 1];
      const end2 = last ? last.offset + last.source.length : offset;
      if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
        onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
      }
      if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
        onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
      return {
        comma,
        found,
        spaceBefore,
        comment,
        hasNewline,
        anchor,
        tag,
        newlineAfterProp,
        end: end2,
        start: start2 ?? end2
      };
    }
    exports2.resolveProps = resolveProps;
  }
});

// node_modules/yaml/dist/compose/util-contains-newline.js
var require_util_contains_newline = __commonJS({
  "node_modules/yaml/dist/compose/util-contains-newline.js"(exports2) {
    "use strict";
    function containsNewline(key2) {
      if (!key2)
        return null;
      switch (key2.type) {
        case "alias":
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          if (key2.source.includes("\n"))
            return true;
          if (key2.end) {
            for (const st of key2.end)
              if (st.type === "newline")
                return true;
          }
          return false;
        case "flow-collection":
          for (const it of key2.items) {
            for (const st of it.start)
              if (st.type === "newline")
                return true;
            if (it.sep) {
              for (const st of it.sep)
                if (st.type === "newline")
                  return true;
            }
            if (containsNewline(it.key) || containsNewline(it.value))
              return true;
          }
          return false;
        default:
          return true;
      }
    }
    exports2.containsNewline = containsNewline;
  }
});

// node_modules/yaml/dist/compose/util-flow-indent-check.js
var require_util_flow_indent_check = __commonJS({
  "node_modules/yaml/dist/compose/util-flow-indent-check.js"(exports2) {
    "use strict";
    var utilContainsNewline = require_util_contains_newline();
    function flowIndentCheck(indent, fc, onError) {
      if (fc?.type === "flow-collection") {
        const end2 = fc.end[0];
        if (end2.indent === indent && (end2.source === "]" || end2.source === "}") && utilContainsNewline.containsNewline(fc)) {
          const msg = "Flow end indicator should be more indented than parent";
          onError(end2, "BAD_INDENT", msg, true);
        }
      }
    }
    exports2.flowIndentCheck = flowIndentCheck;
  }
});

// node_modules/yaml/dist/compose/util-map-includes.js
var require_util_map_includes = __commonJS({
  "node_modules/yaml/dist/compose/util-map-includes.js"(exports2) {
    "use strict";
    var identity = require_identity();
    function mapIncludes(ctx, items, search) {
      const { uniqueKeys } = ctx.options;
      if (uniqueKeys === false)
        return false;
      const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || identity.isScalar(a) && identity.isScalar(b) && a.value === b.value;
      return items.some((pair) => isEqual(pair.key, search));
    }
    exports2.mapIncludes = mapIncludes;
  }
});

// node_modules/yaml/dist/compose/resolve-block-map.js
var require_resolve_block_map = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-map.js"(exports2) {
    "use strict";
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    var utilMapIncludes = require_util_map_includes();
    var startColMsg = "All mapping items must start at the same column";
    function resolveBlockMap({ composeNode, composeEmptyNode }, ctx, bm, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLMap.YAMLMap;
      const map = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      let offset = bm.offset;
      let commentEnd = null;
      for (const collItem of bm.items) {
        const { start: start2, key: key2, sep, value } = collItem;
        const keyProps = resolveProps.resolveProps(start2, {
          indicator: "explicit-key-ind",
          next: key2 ?? sep?.[0],
          offset,
          onError,
          parentIndent: bm.indent,
          startOnNewline: true
        });
        const implicitKey = !keyProps.found;
        if (implicitKey) {
          if (key2) {
            if (key2.type === "block-seq")
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
            else if ("indent" in key2 && key2.indent !== bm.indent)
              onError(offset, "BAD_INDENT", startColMsg);
          }
          if (!keyProps.anchor && !keyProps.tag && !sep) {
            commentEnd = keyProps.end;
            if (keyProps.comment) {
              if (map.comment)
                map.comment += "\n" + keyProps.comment;
              else
                map.comment = keyProps.comment;
            }
            continue;
          }
          if (keyProps.newlineAfterProp || utilContainsNewline.containsNewline(key2)) {
            onError(key2 ?? start2[start2.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
          }
        } else if (keyProps.found?.indent !== bm.indent) {
          onError(offset, "BAD_INDENT", startColMsg);
        }
        ctx.atKey = true;
        const keyStart = keyProps.end;
        const keyNode = key2 ? composeNode(ctx, key2, keyProps, onError) : composeEmptyNode(ctx, keyStart, start2, null, keyProps, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bm.indent, key2, onError);
        ctx.atKey = false;
        if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
          onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
        const valueProps = resolveProps.resolveProps(sep ?? [], {
          indicator: "map-value-ind",
          next: value,
          offset: keyNode.range[2],
          onError,
          parentIndent: bm.indent,
          startOnNewline: !key2 || key2.type === "block-scalar"
        });
        offset = valueProps.end;
        if (valueProps.found) {
          if (implicitKey) {
            if (value?.type === "block-map" && !valueProps.hasNewline)
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
            if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
              onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : composeEmptyNode(ctx, offset, sep, null, valueProps, onError);
          if (ctx.schema.compat)
            utilFlowIndentCheck.flowIndentCheck(bm.indent, value, onError);
          offset = valueNode.range[2];
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        } else {
          if (implicitKey)
            onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
          if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        }
      }
      if (commentEnd && commentEnd < offset)
        onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
      map.range = [bm.offset, offset, commentEnd ?? offset];
      return map;
    }
    exports2.resolveBlockMap = resolveBlockMap;
  }
});

// node_modules/yaml/dist/compose/resolve-block-seq.js
var require_resolve_block_seq = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-seq.js"(exports2) {
    "use strict";
    var YAMLSeq = require_YAMLSeq();
    var resolveProps = require_resolve_props();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    function resolveBlockSeq({ composeNode, composeEmptyNode }, ctx, bs, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLSeq.YAMLSeq;
      const seq = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = bs.offset;
      let commentEnd = null;
      for (const { start: start2, value } of bs.items) {
        const props = resolveProps.resolveProps(start2, {
          indicator: "seq-item-ind",
          next: value,
          offset,
          onError,
          parentIndent: bs.indent,
          startOnNewline: true
        });
        if (!props.found) {
          if (props.anchor || props.tag || value) {
            if (value?.type === "block-seq")
              onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
            else
              onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
          } else {
            commentEnd = props.end;
            if (props.comment)
              seq.comment = props.comment;
            continue;
          }
        }
        const node = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start2, null, props, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bs.indent, value, onError);
        offset = node.range[2];
        seq.items.push(node);
      }
      seq.range = [bs.offset, offset, commentEnd ?? offset];
      return seq;
    }
    exports2.resolveBlockSeq = resolveBlockSeq;
  }
});

// node_modules/yaml/dist/compose/resolve-end.js
var require_resolve_end = __commonJS({
  "node_modules/yaml/dist/compose/resolve-end.js"(exports2) {
    "use strict";
    function resolveEnd(end2, offset, reqSpace, onError) {
      let comment = "";
      if (end2) {
        let hasSpace = false;
        let sep = "";
        for (const token of end2) {
          const { source, type } = token;
          switch (type) {
            case "space":
              hasSpace = true;
              break;
            case "comment": {
              if (reqSpace && !hasSpace)
                onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
              const cb = source.substring(1) || " ";
              if (!comment)
                comment = cb;
              else
                comment += sep + cb;
              sep = "";
              break;
            }
            case "newline":
              if (comment)
                sep += source;
              hasSpace = true;
              break;
            default:
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
          }
          offset += source.length;
        }
      }
      return { comment, offset };
    }
    exports2.resolveEnd = resolveEnd;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-collection.js
var require_resolve_flow_collection = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-collection.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilMapIncludes = require_util_map_includes();
    var blockMsg = "Block collections are not allowed within flow collections";
    var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
    function resolveFlowCollection({ composeNode, composeEmptyNode }, ctx, fc, onError, tag) {
      const isMap3 = fc.start.source === "{";
      const fcName = isMap3 ? "flow map" : "flow sequence";
      const NodeClass = tag?.nodeClass ?? (isMap3 ? YAMLMap.YAMLMap : YAMLSeq.YAMLSeq);
      const coll = new NodeClass(ctx.schema);
      coll.flow = true;
      const atRoot = ctx.atRoot;
      if (atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = fc.offset + fc.start.source.length;
      for (let i = 0; i < fc.items.length; ++i) {
        const collItem = fc.items[i];
        const { start: start2, key: key2, sep, value } = collItem;
        const props = resolveProps.resolveProps(start2, {
          flow: fcName,
          indicator: "explicit-key-ind",
          next: key2 ?? sep?.[0],
          offset,
          onError,
          parentIndent: fc.indent,
          startOnNewline: false
        });
        if (!props.found) {
          if (!props.anchor && !props.tag && !sep && !value) {
            if (i === 0 && props.comma)
              onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
            else if (i < fc.items.length - 1)
              onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
            if (props.comment) {
              if (coll.comment)
                coll.comment += "\n" + props.comment;
              else
                coll.comment = props.comment;
            }
            offset = props.end;
            continue;
          }
          if (!isMap3 && ctx.options.strict && utilContainsNewline.containsNewline(key2))
            onError(
              key2,
              // checked by containsNewline()
              "MULTILINE_IMPLICIT_KEY",
              "Implicit keys of flow sequence pairs need to be on a single line"
            );
        }
        if (i === 0) {
          if (props.comma)
            onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
        } else {
          if (!props.comma)
            onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
          if (props.comment) {
            let prevItemComment = "";
            loop: for (const st of start2) {
              switch (st.type) {
                case "comma":
                case "space":
                  break;
                case "comment":
                  prevItemComment = st.source.substring(1);
                  break loop;
                default:
                  break loop;
              }
            }
            if (prevItemComment) {
              let prev = coll.items[coll.items.length - 1];
              if (identity.isPair(prev))
                prev = prev.value ?? prev.key;
              if (prev.comment)
                prev.comment += "\n" + prevItemComment;
              else
                prev.comment = prevItemComment;
              props.comment = props.comment.substring(prevItemComment.length + 1);
            }
          }
        }
        if (!isMap3 && !sep && !props.found) {
          const valueNode = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, sep, null, props, onError);
          coll.items.push(valueNode);
          offset = valueNode.range[2];
          if (isBlock(value))
            onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
        } else {
          ctx.atKey = true;
          const keyStart = props.end;
          const keyNode = key2 ? composeNode(ctx, key2, props, onError) : composeEmptyNode(ctx, keyStart, start2, null, props, onError);
          if (isBlock(key2))
            onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
          ctx.atKey = false;
          const valueProps = resolveProps.resolveProps(sep ?? [], {
            flow: fcName,
            indicator: "map-value-ind",
            next: value,
            offset: keyNode.range[2],
            onError,
            parentIndent: fc.indent,
            startOnNewline: false
          });
          if (valueProps.found) {
            if (!isMap3 && !props.found && ctx.options.strict) {
              if (sep)
                for (const st of sep) {
                  if (st === valueProps.found)
                    break;
                  if (st.type === "newline") {
                    onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                    break;
                  }
                }
              if (props.start < valueProps.found.offset - 1024)
                onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
            }
          } else if (value) {
            if ("source" in value && value.source?.[0] === ":")
              onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
            else
              onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode(ctx, valueProps.end, sep, null, valueProps, onError) : null;
          if (valueNode) {
            if (isBlock(value))
              onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
          } else if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          if (isMap3) {
            const map = coll;
            if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
              onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
            map.items.push(pair);
          } else {
            const map = new YAMLMap.YAMLMap(ctx.schema);
            map.flow = true;
            map.items.push(pair);
            const endRange = (valueNode ?? keyNode).range;
            map.range = [keyNode.range[0], endRange[1], endRange[2]];
            coll.items.push(map);
          }
          offset = valueNode ? valueNode.range[2] : valueProps.end;
        }
      }
      const expectedEnd = isMap3 ? "}" : "]";
      const [ce, ...ee] = fc.end;
      let cePos = offset;
      if (ce?.source === expectedEnd)
        cePos = ce.offset + ce.source.length;
      else {
        const name = fcName[0].toUpperCase() + fcName.substring(1);
        const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
        onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
        if (ce && ce.source.length !== 1)
          ee.unshift(ce);
      }
      if (ee.length > 0) {
        const end2 = resolveEnd.resolveEnd(ee, cePos, ctx.options.strict, onError);
        if (end2.comment) {
          if (coll.comment)
            coll.comment += "\n" + end2.comment;
          else
            coll.comment = end2.comment;
        }
        coll.range = [fc.offset, cePos, end2.offset];
      } else {
        coll.range = [fc.offset, cePos, cePos];
      }
      return coll;
    }
    exports2.resolveFlowCollection = resolveFlowCollection;
  }
});

// node_modules/yaml/dist/compose/compose-collection.js
var require_compose_collection = __commonJS({
  "node_modules/yaml/dist/compose/compose-collection.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveBlockMap = require_resolve_block_map();
    var resolveBlockSeq = require_resolve_block_seq();
    var resolveFlowCollection = require_resolve_flow_collection();
    function resolveCollection(CN, ctx, token, onError, tagName, tag) {
      const coll = token.type === "block-map" ? resolveBlockMap.resolveBlockMap(CN, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq.resolveBlockSeq(CN, ctx, token, onError, tag) : resolveFlowCollection.resolveFlowCollection(CN, ctx, token, onError, tag);
      const Coll = coll.constructor;
      if (tagName === "!" || tagName === Coll.tagName) {
        coll.tag = Coll.tagName;
        return coll;
      }
      if (tagName)
        coll.tag = tagName;
      return coll;
    }
    function composeCollection(CN, ctx, token, props, onError) {
      const tagToken = props.tag;
      const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
      if (token.type === "block-seq") {
        const { anchor, newlineAfterProp: nl } = props;
        const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
        if (lastProp && (!nl || nl.offset < lastProp.offset)) {
          const message = "Missing newline after block sequence props";
          onError(lastProp, "MISSING_CHAR", message);
        }
      }
      const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
      if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.YAMLSeq.tagName && expType === "seq") {
        return resolveCollection(CN, ctx, token, onError, tagName);
      }
      let tag = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
      if (!tag) {
        const kt = ctx.schema.knownTags[tagName];
        if (kt?.collection === expType) {
          ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
          tag = kt;
        } else {
          if (kt) {
            onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
          } else {
            onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
          }
          return resolveCollection(CN, ctx, token, onError, tagName);
        }
      }
      const coll = resolveCollection(CN, ctx, token, onError, tagName, tag);
      const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
      const node = identity.isNode(res) ? res : new Scalar.Scalar(res);
      node.range = coll.range;
      node.tag = tagName;
      if (tag?.format)
        node.format = tag.format;
      return node;
    }
    exports2.composeCollection = composeCollection;
  }
});

// node_modules/yaml/dist/compose/resolve-block-scalar.js
var require_resolve_block_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-scalar.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    function resolveBlockScalar(ctx, scalar, onError) {
      const start2 = scalar.offset;
      const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
      if (!header)
        return { value: "", type: null, comment: "", range: [start2, start2, start2] };
      const type = header.mode === ">" ? Scalar.Scalar.BLOCK_FOLDED : Scalar.Scalar.BLOCK_LITERAL;
      const lines = scalar.source ? splitLines(scalar.source) : [];
      let chompStart = lines.length;
      for (let i = lines.length - 1; i >= 0; --i) {
        const content = lines[i][1];
        if (content === "" || content === "\r")
          chompStart = i;
        else
          break;
      }
      if (chompStart === 0) {
        const value2 = header.chomp === "+" && lines.length > 0 ? "\n".repeat(Math.max(1, lines.length - 1)) : "";
        let end3 = start2 + header.length;
        if (scalar.source)
          end3 += scalar.source.length;
        return { value: value2, type, comment: header.comment, range: [start2, end3, end3] };
      }
      let trimIndent = scalar.indent + header.indent;
      let offset = scalar.offset + header.length;
      let contentStart = 0;
      for (let i = 0; i < chompStart; ++i) {
        const [indent, content] = lines[i];
        if (content === "" || content === "\r") {
          if (header.indent === 0 && indent.length > trimIndent)
            trimIndent = indent.length;
        } else {
          if (indent.length < trimIndent) {
            const message = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
            onError(offset + indent.length, "MISSING_CHAR", message);
          }
          if (header.indent === 0)
            trimIndent = indent.length;
          contentStart = i;
          if (trimIndent === 0 && !ctx.atRoot) {
            const message = "Block scalar values in collections must be indented";
            onError(offset, "BAD_INDENT", message);
          }
          break;
        }
        offset += indent.length + content.length + 1;
      }
      for (let i = lines.length - 1; i >= chompStart; --i) {
        if (lines[i][0].length > trimIndent)
          chompStart = i + 1;
      }
      let value = "";
      let sep = "";
      let prevMoreIndented = false;
      for (let i = 0; i < contentStart; ++i)
        value += lines[i][0].slice(trimIndent) + "\n";
      for (let i = contentStart; i < chompStart; ++i) {
        let [indent, content] = lines[i];
        offset += indent.length + content.length + 1;
        const crlf = content[content.length - 1] === "\r";
        if (crlf)
          content = content.slice(0, -1);
        if (content && indent.length < trimIndent) {
          const src = header.indent ? "explicit indentation indicator" : "first line";
          const message = `Block scalar lines must not be less indented than their ${src}`;
          onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
          indent = "";
        }
        if (type === Scalar.Scalar.BLOCK_LITERAL) {
          value += sep + indent.slice(trimIndent) + content;
          sep = "\n";
        } else if (indent.length > trimIndent || content[0] === "	") {
          if (sep === " ")
            sep = "\n";
          else if (!prevMoreIndented && sep === "\n")
            sep = "\n\n";
          value += sep + indent.slice(trimIndent) + content;
          sep = "\n";
          prevMoreIndented = true;
        } else if (content === "") {
          if (sep === "\n")
            value += "\n";
          else
            sep = "\n";
        } else {
          value += sep + content;
          sep = " ";
          prevMoreIndented = false;
        }
      }
      switch (header.chomp) {
        case "-":
          break;
        case "+":
          for (let i = chompStart; i < lines.length; ++i)
            value += "\n" + lines[i][0].slice(trimIndent);
          if (value[value.length - 1] !== "\n")
            value += "\n";
          break;
        default:
          value += "\n";
      }
      const end2 = start2 + header.length + scalar.source.length;
      return { value, type, comment: header.comment, range: [start2, end2, end2] };
    }
    function parseBlockScalarHeader({ offset, props }, strict, onError) {
      if (props[0].type !== "block-scalar-header") {
        onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
        return null;
      }
      const { source } = props[0];
      const mode = source[0];
      let indent = 0;
      let chomp = "";
      let error = -1;
      for (let i = 1; i < source.length; ++i) {
        const ch = source[i];
        if (!chomp && (ch === "-" || ch === "+"))
          chomp = ch;
        else {
          const n = Number(ch);
          if (!indent && n)
            indent = n;
          else if (error === -1)
            error = offset + i;
        }
      }
      if (error !== -1)
        onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
      let hasSpace = false;
      let comment = "";
      let length = source.length;
      for (let i = 1; i < props.length; ++i) {
        const token = props[i];
        switch (token.type) {
          case "space":
            hasSpace = true;
          // fallthrough
          case "newline":
            length += token.source.length;
            break;
          case "comment":
            if (strict && !hasSpace) {
              const message = "Comments must be separated from other tokens by white space characters";
              onError(token, "MISSING_CHAR", message);
            }
            length += token.source.length;
            comment = token.source.substring(1);
            break;
          case "error":
            onError(token, "UNEXPECTED_TOKEN", token.message);
            length += token.source.length;
            break;
          /* istanbul ignore next should not happen */
          default: {
            const message = `Unexpected token in block scalar header: ${token.type}`;
            onError(token, "UNEXPECTED_TOKEN", message);
            const ts = token.source;
            if (ts && typeof ts === "string")
              length += ts.length;
          }
        }
      }
      return { mode, indent, chomp, comment, length };
    }
    function splitLines(source) {
      const split = source.split(/\n( *)/);
      const first = split[0];
      const m = first.match(/^( *)/);
      const line0 = m?.[1] ? [m[1], first.slice(m[1].length)] : ["", first];
      const lines = [line0];
      for (let i = 1; i < split.length; i += 2)
        lines.push([split[i], split[i + 1]]);
      return lines;
    }
    exports2.resolveBlockScalar = resolveBlockScalar;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-scalar.js
var require_resolve_flow_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-scalar.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    var resolveEnd = require_resolve_end();
    function resolveFlowScalar(scalar, strict, onError) {
      const { offset, type, source, end: end2 } = scalar;
      let _type;
      let value;
      const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
      switch (type) {
        case "scalar":
          _type = Scalar.Scalar.PLAIN;
          value = plainValue(source, _onError);
          break;
        case "single-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_SINGLE;
          value = singleQuotedValue(source, _onError);
          break;
        case "double-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_DOUBLE;
          value = doubleQuotedValue(source, _onError);
          break;
        /* istanbul ignore next should not happen */
        default:
          onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
          return {
            value: "",
            type: null,
            comment: "",
            range: [offset, offset + source.length, offset + source.length]
          };
      }
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end2, valueEnd, strict, onError);
      return {
        value,
        type: _type,
        comment: re.comment,
        range: [offset, valueEnd, re.offset]
      };
    }
    function plainValue(source, onError) {
      let badChar = "";
      switch (source[0]) {
        /* istanbul ignore next should not happen */
        case "	":
          badChar = "a tab character";
          break;
        case ",":
          badChar = "flow indicator character ,";
          break;
        case "%":
          badChar = "directive indicator character %";
          break;
        case "|":
        case ">": {
          badChar = `block scalar indicator ${source[0]}`;
          break;
        }
        case "@":
        case "`": {
          badChar = `reserved character ${source[0]}`;
          break;
        }
      }
      if (badChar)
        onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
      return unfoldLines(source);
    }
    function singleQuotedValue(source, onError) {
      if (source[source.length - 1] !== "'" || source.length === 1)
        onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
      return unfoldLines(source.slice(1, -1)).replace(/''/g, "'");
    }
    function unfoldLines(source) {
      const line = /(.*?)\r?\n/sy;
      let match = line.exec(source);
      if (!match)
        return source;
      let trimEnd, trimBoth;
      try {
        trimEnd = new RegExp("(?<![ 	])[ 	]+$");
        trimBoth = new RegExp("^[ 	]+|(?<![ 	])[ 	]+$", "g");
      } catch {
        trimEnd = /[ \t]+$/;
        trimBoth = /^[ \t]+|[ \t]+$/g;
      }
      let res = match[1].replace(trimEnd, "");
      let sep = " ";
      let pos = line.lastIndex;
      while (match = line.exec(source)) {
        const lm = match[1].replace(trimBoth, "");
        if (lm === "") {
          if (sep === "\n")
            res += sep;
          else
            sep = "\n";
        } else {
          res += sep + lm;
          sep = " ";
        }
        pos = line.lastIndex;
      }
      const last = /[ \t]*(.*)/sy;
      last.lastIndex = pos;
      match = last.exec(source);
      return res + sep + (match?.[1] ?? "");
    }
    function doubleQuotedValue(source, onError) {
      let res = "";
      for (let i = 1; i < source.length - 1; ++i) {
        const ch = source[i];
        if (ch === "\r" && source[i + 1] === "\n")
          continue;
        if (ch === "\n") {
          const { fold, offset } = foldNewline(source, i);
          res += fold;
          i = offset;
        } else if (ch === "\\") {
          let next = source[++i];
          const cc = escapeCodes[next];
          if (cc)
            res += cc;
          else if (next === "\n") {
            next = source[i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "\r" && source[i + 1] === "\n") {
            next = source[++i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "x" || next === "u" || next === "U") {
            const length = next === "x" ? 2 : next === "u" ? 4 : 8;
            res += parseCharCode(source, i + 1, length, onError);
            i += length;
          } else {
            const raw = source.substr(i - 1, 2);
            onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
            res += raw;
          }
        } else if (ch === " " || ch === "	") {
          const wsStart = i;
          let next = source[i + 1];
          while (next === " " || next === "	")
            next = source[++i + 1];
          if (next !== "\n" && !(next === "\r" && source[i + 2] === "\n"))
            res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
        } else {
          res += ch;
        }
      }
      if (source[source.length - 1] !== '"' || source.length === 1)
        onError(source.length, "MISSING_CHAR", 'Missing closing "quote');
      return res;
    }
    function foldNewline(source, offset) {
      let fold = "";
      let ch = source[offset + 1];
      while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
        if (ch === "\r" && source[offset + 2] !== "\n")
          break;
        if (ch === "\n")
          fold += "\n";
        offset += 1;
        ch = source[offset + 1];
      }
      if (!fold)
        fold = " ";
      return { fold, offset };
    }
    var escapeCodes = {
      "0": "\0",
      // null character
      a: "\x07",
      // bell character
      b: "\b",
      // backspace
      e: "\x1B",
      // escape character
      f: "\f",
      // form feed
      n: "\n",
      // line feed
      r: "\r",
      // carriage return
      t: "	",
      // horizontal tab
      v: "\v",
      // vertical tab
      N: "\x85",
      // Unicode next line
      _: "\xA0",
      // Unicode non-breaking space
      L: "\u2028",
      // Unicode line separator
      P: "\u2029",
      // Unicode paragraph separator
      " ": " ",
      '"': '"',
      "/": "/",
      "\\": "\\",
      "	": "	"
    };
    function parseCharCode(source, offset, length, onError) {
      const cc = source.substr(offset, length);
      const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
      const code = ok ? parseInt(cc, 16) : NaN;
      try {
        return String.fromCodePoint(code);
      } catch {
        const raw = source.substr(offset - 2, length + 2);
        onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
        return raw;
      }
    }
    exports2.resolveFlowScalar = resolveFlowScalar;
  }
});

// node_modules/yaml/dist/compose/compose-scalar.js
var require_compose_scalar = __commonJS({
  "node_modules/yaml/dist/compose/compose-scalar.js"(exports2) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    function composeScalar(ctx, token, tagToken, onError) {
      const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar.resolveBlockScalar(ctx, token, onError) : resolveFlowScalar.resolveFlowScalar(token, ctx.options.strict, onError);
      const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
      let tag;
      if (ctx.options.stringKeys && ctx.atKey) {
        tag = ctx.schema[identity.SCALAR];
      } else if (tagName)
        tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
      else if (token.type === "scalar")
        tag = findScalarTagByTest(ctx, value, token, onError);
      else
        tag = ctx.schema[identity.SCALAR];
      let scalar;
      try {
        const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
        scalar = identity.isScalar(res) ? res : new Scalar.Scalar(res);
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
        scalar = new Scalar.Scalar(value);
      }
      scalar.range = range;
      scalar.source = value;
      if (type)
        scalar.type = type;
      if (tagName)
        scalar.tag = tagName;
      if (tag.format)
        scalar.format = tag.format;
      if (comment)
        scalar.comment = comment;
      return scalar;
    }
    function findScalarTagByName(schema, value, tagName, tagToken, onError) {
      if (tagName === "!")
        return schema[identity.SCALAR];
      const matchWithTest = [];
      for (const tag of schema.tags) {
        if (!tag.collection && tag.tag === tagName) {
          if (tag.default && tag.test)
            matchWithTest.push(tag);
          else
            return tag;
        }
      }
      for (const tag of matchWithTest)
        if (tag.test?.test(value))
          return tag;
      const kt = schema.knownTags[tagName];
      if (kt && !kt.collection) {
        schema.tags.push(Object.assign({}, kt, { default: false, test: void 0 }));
        return kt;
      }
      onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
      return schema[identity.SCALAR];
    }
    function findScalarTagByTest({ atKey, directives, schema }, value, token, onError) {
      const tag = schema.tags.find((tag2) => (tag2.default === true || atKey && tag2.default === "key") && tag2.test?.test(value)) || schema[identity.SCALAR];
      if (schema.compat) {
        const compat = schema.compat.find((tag2) => tag2.default && tag2.test?.test(value)) ?? schema[identity.SCALAR];
        if (tag.tag !== compat.tag) {
          const ts = directives.tagString(tag.tag);
          const cs = directives.tagString(compat.tag);
          const msg = `Value may be parsed as either ${ts} or ${cs}`;
          onError(token, "TAG_RESOLVE_FAILED", msg, true);
        }
      }
      return tag;
    }
    exports2.composeScalar = composeScalar;
  }
});

// node_modules/yaml/dist/compose/util-empty-scalar-position.js
var require_util_empty_scalar_position = __commonJS({
  "node_modules/yaml/dist/compose/util-empty-scalar-position.js"(exports2) {
    "use strict";
    function emptyScalarPosition(offset, before, pos) {
      if (before) {
        pos ?? (pos = before.length);
        for (let i = pos - 1; i >= 0; --i) {
          let st = before[i];
          switch (st.type) {
            case "space":
            case "comment":
            case "newline":
              offset -= st.source.length;
              continue;
          }
          st = before[++i];
          while (st?.type === "space") {
            offset += st.source.length;
            st = before[++i];
          }
          break;
        }
      }
      return offset;
    }
    exports2.emptyScalarPosition = emptyScalarPosition;
  }
});

// node_modules/yaml/dist/compose/compose-node.js
var require_compose_node = __commonJS({
  "node_modules/yaml/dist/compose/compose-node.js"(exports2) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var composeCollection = require_compose_collection();
    var composeScalar = require_compose_scalar();
    var resolveEnd = require_resolve_end();
    var utilEmptyScalarPosition = require_util_empty_scalar_position();
    var CN = { composeNode, composeEmptyNode };
    function composeNode(ctx, token, props, onError) {
      const atKey = ctx.atKey;
      const { spaceBefore, comment, anchor, tag } = props;
      let node;
      let isSrcToken = true;
      switch (token.type) {
        case "alias":
          node = composeAlias(ctx, token, onError);
          if (anchor || tag)
            onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
          break;
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "block-scalar":
          node = composeScalar.composeScalar(ctx, token, tag, onError);
          if (anchor)
            node.anchor = anchor.source.substring(1);
          break;
        case "block-map":
        case "block-seq":
        case "flow-collection":
          try {
            node = composeCollection.composeCollection(CN, ctx, token, props, onError);
            if (anchor)
              node.anchor = anchor.source.substring(1);
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            onError(token, "RESOURCE_EXHAUSTION", message);
          }
          break;
        default: {
          const message = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
          onError(token, "UNEXPECTED_TOKEN", message);
          isSrcToken = false;
        }
      }
      node ?? (node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError));
      if (anchor && node.anchor === "")
        onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      if (atKey && ctx.options.stringKeys && (!identity.isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
        const msg = "With stringKeys, all keys must be strings";
        onError(tag ?? token, "NON_STRING_KEY", msg);
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        if (token.type === "scalar" && token.source === "")
          node.comment = comment;
        else
          node.commentBefore = comment;
      }
      if (ctx.options.keepSourceTokens && isSrcToken)
        node.srcToken = token;
      return node;
    }
    function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end: end2 }, onError) {
      const token = {
        type: "scalar",
        offset: utilEmptyScalarPosition.emptyScalarPosition(offset, before, pos),
        indent: -1,
        source: ""
      };
      const node = composeScalar.composeScalar(ctx, token, tag, onError);
      if (anchor) {
        node.anchor = anchor.source.substring(1);
        if (node.anchor === "")
          onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        node.comment = comment;
        node.range[2] = end2;
      }
      return node;
    }
    function composeAlias({ options }, { offset, source, end: end2 }, onError) {
      const alias = new Alias.Alias(source.substring(1));
      if (alias.source === "")
        onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
      if (alias.source.endsWith(":"))
        onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end2, valueEnd, options.strict, onError);
      alias.range = [offset, valueEnd, re.offset];
      if (re.comment)
        alias.comment = re.comment;
      return alias;
    }
    exports2.composeEmptyNode = composeEmptyNode;
    exports2.composeNode = composeNode;
  }
});

// node_modules/yaml/dist/compose/compose-doc.js
var require_compose_doc = __commonJS({
  "node_modules/yaml/dist/compose/compose-doc.js"(exports2) {
    "use strict";
    var Document = require_Document();
    var composeNode = require_compose_node();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    function composeDoc(options, directives, { offset, start: start2, value, end: end2 }, onError) {
      const opts = Object.assign({ _directives: directives }, options);
      const doc = new Document.Document(void 0, opts);
      const ctx = {
        atKey: false,
        atRoot: true,
        directives: doc.directives,
        options: doc.options,
        schema: doc.schema
      };
      const props = resolveProps.resolveProps(start2, {
        indicator: "doc-start",
        next: value ?? end2?.[0],
        offset,
        onError,
        parentIndent: 0,
        startOnNewline: true
      });
      if (props.found) {
        doc.directives.docStart = true;
        if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
          onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
      }
      doc.contents = value ? composeNode.composeNode(ctx, value, props, onError) : composeNode.composeEmptyNode(ctx, props.end, start2, null, props, onError);
      const contentEnd = doc.contents.range[2];
      const re = resolveEnd.resolveEnd(end2, contentEnd, false, onError);
      if (re.comment)
        doc.comment = re.comment;
      doc.range = [offset, contentEnd, re.offset];
      return doc;
    }
    exports2.composeDoc = composeDoc;
  }
});

// node_modules/yaml/dist/compose/composer.js
var require_composer = __commonJS({
  "node_modules/yaml/dist/compose/composer.js"(exports2) {
    "use strict";
    var node_process = require("process");
    var directives = require_directives();
    var Document = require_Document();
    var errors = require_errors();
    var identity = require_identity();
    var composeDoc = require_compose_doc();
    var resolveEnd = require_resolve_end();
    function getErrorPos(src) {
      if (typeof src === "number")
        return [src, src + 1];
      if (Array.isArray(src))
        return src.length === 2 ? src : [src[0], src[1]];
      const { offset, source } = src;
      return [offset, offset + (typeof source === "string" ? source.length : 1)];
    }
    function parsePrelude(prelude) {
      let comment = "";
      let atComment = false;
      let afterEmptyLine = false;
      for (let i = 0; i < prelude.length; ++i) {
        const source = prelude[i];
        switch (source[0]) {
          case "#":
            comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source.substring(1) || " ");
            atComment = true;
            afterEmptyLine = false;
            break;
          case "%":
            if (prelude[i + 1]?.[0] !== "#")
              i += 1;
            atComment = false;
            break;
          default:
            if (!atComment)
              afterEmptyLine = true;
            atComment = false;
        }
      }
      return { comment, afterEmptyLine };
    }
    var Composer = class {
      constructor(options = {}) {
        this.doc = null;
        this.atDirectives = false;
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
        this.onError = (source, code, message, warning) => {
          const pos = getErrorPos(source);
          if (warning)
            this.warnings.push(new errors.YAMLWarning(pos, code, message));
          else
            this.errors.push(new errors.YAMLParseError(pos, code, message));
        };
        this.directives = new directives.Directives({ version: options.version || "1.2" });
        this.options = options;
      }
      decorate(doc, afterDoc) {
        const { comment, afterEmptyLine } = parsePrelude(this.prelude);
        if (comment) {
          const dc = doc.contents;
          if (afterDoc) {
            doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
          } else if (afterEmptyLine || doc.directives.docStart || !dc) {
            doc.commentBefore = comment;
          } else if (identity.isCollection(dc) && !dc.flow && dc.items.length > 0) {
            let it = dc.items[0];
            if (identity.isPair(it))
              it = it.key;
            const cb = it.commentBefore;
            it.commentBefore = cb ? `${comment}
${cb}` : comment;
          } else {
            const cb = dc.commentBefore;
            dc.commentBefore = cb ? `${comment}
${cb}` : comment;
          }
        }
        if (afterDoc) {
          for (let i = 0; i < this.errors.length; ++i)
            doc.errors.push(this.errors[i]);
          for (let i = 0; i < this.warnings.length; ++i)
            doc.warnings.push(this.warnings[i]);
        } else {
          doc.errors = this.errors;
          doc.warnings = this.warnings;
        }
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
      }
      /**
       * Current stream status information.
       *
       * Mostly useful at the end of input for an empty stream.
       */
      streamInfo() {
        return {
          comment: parsePrelude(this.prelude).comment,
          directives: this.directives,
          errors: this.errors,
          warnings: this.warnings
        };
      }
      /**
       * Compose tokens into documents.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *compose(tokens2, forceDoc = false, endOffset = -1) {
        for (const token of tokens2)
          yield* this.next(token);
        yield* this.end(forceDoc, endOffset);
      }
      /** Advance the composer by one CST token. */
      *next(token) {
        if (node_process.env.LOG_STREAM)
          console.dir(token, { depth: null });
        switch (token.type) {
          case "directive":
            this.directives.add(token.source, (offset, message, warning) => {
              const pos = getErrorPos(token);
              pos[0] += offset;
              this.onError(pos, "BAD_DIRECTIVE", message, warning);
            });
            this.prelude.push(token.source);
            this.atDirectives = true;
            break;
          case "document": {
            const doc = composeDoc.composeDoc(this.options, this.directives, token, this.onError);
            if (this.atDirectives && !doc.directives.docStart)
              this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
            this.decorate(doc, false);
            if (this.doc)
              yield this.doc;
            this.doc = doc;
            this.atDirectives = false;
            break;
          }
          case "byte-order-mark":
          case "space":
            break;
          case "comment":
          case "newline":
            this.prelude.push(token.source);
            break;
          case "error": {
            const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
            const error = new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
            if (this.atDirectives || !this.doc)
              this.errors.push(error);
            else
              this.doc.errors.push(error);
            break;
          }
          case "doc-end": {
            if (!this.doc) {
              const msg = "Unexpected doc-end without preceding document";
              this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
              break;
            }
            this.doc.directives.docEnd = true;
            const end2 = resolveEnd.resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
            this.decorate(this.doc, true);
            if (end2.comment) {
              const dc = this.doc.comment;
              this.doc.comment = dc ? `${dc}
${end2.comment}` : end2.comment;
            }
            this.doc.range[2] = end2.offset;
            break;
          }
          default:
            this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
        }
      }
      /**
       * Call at end of input to yield any remaining document.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *end(forceDoc = false, endOffset = -1) {
        if (this.doc) {
          this.decorate(this.doc, true);
          yield this.doc;
          this.doc = null;
        } else if (forceDoc) {
          const opts = Object.assign({ _directives: this.directives }, this.options);
          const doc = new Document.Document(void 0, opts);
          if (this.atDirectives)
            this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
          doc.range = [0, endOffset, endOffset];
          this.decorate(doc, false);
          yield doc;
        }
      }
    };
    exports2.Composer = Composer;
  }
});

// node_modules/yaml/dist/parse/cst-scalar.js
var require_cst_scalar = __commonJS({
  "node_modules/yaml/dist/parse/cst-scalar.js"(exports2) {
    "use strict";
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    var errors = require_errors();
    var stringifyString = require_stringifyString();
    function resolveAsScalar(token, strict = true, onError) {
      if (token) {
        const _onError = (pos, code, message) => {
          const offset = typeof pos === "number" ? pos : Array.isArray(pos) ? pos[0] : pos.offset;
          if (onError)
            onError(offset, code, message);
          else
            throw new errors.YAMLParseError([offset, offset + 1], code, message);
        };
        switch (token.type) {
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return resolveFlowScalar.resolveFlowScalar(token, strict, _onError);
          case "block-scalar":
            return resolveBlockScalar.resolveBlockScalar({ options: { strict } }, token, _onError);
        }
      }
      return null;
    }
    function createScalarToken(value, context2) {
      const { implicitKey = false, indent, inFlow = false, offset = -1, type = "PLAIN" } = context2;
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey,
        indent: indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      const end2 = context2.end ?? [
        { type: "newline", offset: -1, indent, source: "\n" }
      ];
      switch (source[0]) {
        case "|":
        case ">": {
          const he = source.indexOf("\n");
          const head = source.substring(0, he);
          const body = source.substring(he + 1) + "\n";
          const props = [
            { type: "block-scalar-header", offset, indent, source: head }
          ];
          if (!addEndtoBlockProps(props, end2))
            props.push({ type: "newline", offset: -1, indent, source: "\n" });
          return { type: "block-scalar", offset, indent, props, source: body };
        }
        case '"':
          return { type: "double-quoted-scalar", offset, indent, source, end: end2 };
        case "'":
          return { type: "single-quoted-scalar", offset, indent, source, end: end2 };
        default:
          return { type: "scalar", offset, indent, source, end: end2 };
      }
    }
    function setScalarValue(token, value, context2 = {}) {
      let { afterKey = false, implicitKey = false, inFlow = false, type } = context2;
      let indent = "indent" in token ? token.indent : null;
      if (afterKey && typeof indent === "number")
        indent += 2;
      if (!type)
        switch (token.type) {
          case "single-quoted-scalar":
            type = "QUOTE_SINGLE";
            break;
          case "double-quoted-scalar":
            type = "QUOTE_DOUBLE";
            break;
          case "block-scalar": {
            const header = token.props[0];
            if (header.type !== "block-scalar-header")
              throw new Error("Invalid block scalar header");
            type = header.source[0] === ">" ? "BLOCK_FOLDED" : "BLOCK_LITERAL";
            break;
          }
          default:
            type = "PLAIN";
        }
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey: implicitKey || indent === null,
        indent: indent !== null && indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      switch (source[0]) {
        case "|":
        case ">":
          setBlockScalarValue(token, source);
          break;
        case '"':
          setFlowScalarValue(token, source, "double-quoted-scalar");
          break;
        case "'":
          setFlowScalarValue(token, source, "single-quoted-scalar");
          break;
        default:
          setFlowScalarValue(token, source, "scalar");
      }
    }
    function setBlockScalarValue(token, source) {
      const he = source.indexOf("\n");
      const head = source.substring(0, he);
      const body = source.substring(he + 1) + "\n";
      if (token.type === "block-scalar") {
        const header = token.props[0];
        if (header.type !== "block-scalar-header")
          throw new Error("Invalid block scalar header");
        header.source = head;
        token.source = body;
      } else {
        const { offset } = token;
        const indent = "indent" in token ? token.indent : -1;
        const props = [
          { type: "block-scalar-header", offset, indent, source: head }
        ];
        if (!addEndtoBlockProps(props, "end" in token ? token.end : void 0))
          props.push({ type: "newline", offset: -1, indent, source: "\n" });
        for (const key2 of Object.keys(token))
          if (key2 !== "type" && key2 !== "offset")
            delete token[key2];
        Object.assign(token, { type: "block-scalar", indent, props, source: body });
      }
    }
    function addEndtoBlockProps(props, end2) {
      if (end2)
        for (const st of end2)
          switch (st.type) {
            case "space":
            case "comment":
              props.push(st);
              break;
            case "newline":
              props.push(st);
              return true;
          }
      return false;
    }
    function setFlowScalarValue(token, source, type) {
      switch (token.type) {
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          token.type = type;
          token.source = source;
          break;
        case "block-scalar": {
          const end2 = token.props.slice(1);
          let oa = source.length;
          if (token.props[0].type === "block-scalar-header")
            oa -= token.props[0].source.length;
          for (const tok of end2)
            tok.offset += oa;
          delete token.props;
          Object.assign(token, { type, source, end: end2 });
          break;
        }
        case "block-map":
        case "block-seq": {
          const offset = token.offset + source.length;
          const nl = { type: "newline", offset, indent: token.indent, source: "\n" };
          delete token.items;
          Object.assign(token, { type, source, end: [nl] });
          break;
        }
        default: {
          const indent = "indent" in token ? token.indent : -1;
          const end2 = "end" in token && Array.isArray(token.end) ? token.end.filter((st) => st.type === "space" || st.type === "comment" || st.type === "newline") : [];
          for (const key2 of Object.keys(token))
            if (key2 !== "type" && key2 !== "offset")
              delete token[key2];
          Object.assign(token, { type, indent, source, end: end2 });
        }
      }
    }
    exports2.createScalarToken = createScalarToken;
    exports2.resolveAsScalar = resolveAsScalar;
    exports2.setScalarValue = setScalarValue;
  }
});

// node_modules/yaml/dist/parse/cst-stringify.js
var require_cst_stringify = __commonJS({
  "node_modules/yaml/dist/parse/cst-stringify.js"(exports2) {
    "use strict";
    var stringify3 = (cst) => "type" in cst ? stringifyToken(cst) : stringifyItem(cst);
    function stringifyToken(token) {
      switch (token.type) {
        case "block-scalar": {
          let res = "";
          for (const tok of token.props)
            res += stringifyToken(tok);
          return res + token.source;
        }
        case "block-map":
        case "block-seq": {
          let res = "";
          for (const item of token.items)
            res += stringifyItem(item);
          return res;
        }
        case "flow-collection": {
          let res = token.start.source;
          for (const item of token.items)
            res += stringifyItem(item);
          for (const st of token.end)
            res += st.source;
          return res;
        }
        case "document": {
          let res = stringifyItem(token);
          if (token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
        default: {
          let res = token.source;
          if ("end" in token && token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
      }
    }
    function stringifyItem({ start: start2, key: key2, sep, value }) {
      let res = "";
      for (const st of start2)
        res += st.source;
      if (key2)
        res += stringifyToken(key2);
      if (sep)
        for (const st of sep)
          res += st.source;
      if (value)
        res += stringifyToken(value);
      return res;
    }
    exports2.stringify = stringify3;
  }
});

// node_modules/yaml/dist/parse/cst-visit.js
var require_cst_visit = __commonJS({
  "node_modules/yaml/dist/parse/cst-visit.js"(exports2) {
    "use strict";
    var BREAK = /* @__PURE__ */ Symbol("break visit");
    var SKIP = /* @__PURE__ */ Symbol("skip children");
    var REMOVE = /* @__PURE__ */ Symbol("remove item");
    function visit3(cst, visitor) {
      if ("type" in cst && cst.type === "document")
        cst = { start: cst.start, value: cst.value };
      _visit(Object.freeze([]), cst, visitor);
    }
    visit3.BREAK = BREAK;
    visit3.SKIP = SKIP;
    visit3.REMOVE = REMOVE;
    visit3.itemAtPath = (cst, path) => {
      let item = cst;
      for (const [field2, index] of path) {
        const tok = item?.[field2];
        if (tok && "items" in tok) {
          item = tok.items[index];
        } else
          return void 0;
      }
      return item;
    };
    visit3.parentCollection = (cst, path) => {
      const parent = visit3.itemAtPath(cst, path.slice(0, -1));
      const field2 = path[path.length - 1][0];
      const coll = parent?.[field2];
      if (coll && "items" in coll)
        return coll;
      throw new Error("Parent collection not found");
    };
    function _visit(path, item, visitor) {
      let ctrl = visitor(item, path);
      if (typeof ctrl === "symbol")
        return ctrl;
      for (const field2 of ["key", "value"]) {
        const token = item[field2];
        if (token && "items" in token) {
          for (let i = 0; i < token.items.length; ++i) {
            const ci = _visit(Object.freeze(path.concat([[field2, i]])), token.items[i], visitor);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              token.items.splice(i, 1);
              i -= 1;
            }
          }
          if (typeof ctrl === "function" && field2 === "key")
            ctrl = ctrl(item, path);
        }
      }
      return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
    }
    exports2.visit = visit3;
  }
});

// node_modules/yaml/dist/parse/cst.js
var require_cst = __commonJS({
  "node_modules/yaml/dist/parse/cst.js"(exports2) {
    "use strict";
    var cstScalar = require_cst_scalar();
    var cstStringify = require_cst_stringify();
    var cstVisit = require_cst_visit();
    var BOM = "\uFEFF";
    var DOCUMENT = "";
    var FLOW_END = "";
    var SCALAR = "";
    var isCollection = (token) => !!token && "items" in token;
    var isScalar2 = (token) => !!token && (token.type === "scalar" || token.type === "single-quoted-scalar" || token.type === "double-quoted-scalar" || token.type === "block-scalar");
    function prettyToken(token) {
      switch (token) {
        case BOM:
          return "<BOM>";
        case DOCUMENT:
          return "<DOC>";
        case FLOW_END:
          return "<FLOW_END>";
        case SCALAR:
          return "<SCALAR>";
        default:
          return JSON.stringify(token);
      }
    }
    function tokenType(source) {
      switch (source) {
        case BOM:
          return "byte-order-mark";
        case DOCUMENT:
          return "doc-mode";
        case FLOW_END:
          return "flow-error-end";
        case SCALAR:
          return "scalar";
        case "---":
          return "doc-start";
        case "...":
          return "doc-end";
        case "":
        case "\n":
        case "\r\n":
          return "newline";
        case "-":
          return "seq-item-ind";
        case "?":
          return "explicit-key-ind";
        case ":":
          return "map-value-ind";
        case "{":
          return "flow-map-start";
        case "}":
          return "flow-map-end";
        case "[":
          return "flow-seq-start";
        case "]":
          return "flow-seq-end";
        case ",":
          return "comma";
      }
      switch (source[0]) {
        case " ":
        case "	":
          return "space";
        case "#":
          return "comment";
        case "%":
          return "directive-line";
        case "*":
          return "alias";
        case "&":
          return "anchor";
        case "!":
          return "tag";
        case "'":
          return "single-quoted-scalar";
        case '"':
          return "double-quoted-scalar";
        case "|":
        case ">":
          return "block-scalar-header";
      }
      return null;
    }
    exports2.createScalarToken = cstScalar.createScalarToken;
    exports2.resolveAsScalar = cstScalar.resolveAsScalar;
    exports2.setScalarValue = cstScalar.setScalarValue;
    exports2.stringify = cstStringify.stringify;
    exports2.visit = cstVisit.visit;
    exports2.BOM = BOM;
    exports2.DOCUMENT = DOCUMENT;
    exports2.FLOW_END = FLOW_END;
    exports2.SCALAR = SCALAR;
    exports2.isCollection = isCollection;
    exports2.isScalar = isScalar2;
    exports2.prettyToken = prettyToken;
    exports2.tokenType = tokenType;
  }
});

// node_modules/yaml/dist/parse/lexer.js
var require_lexer = __commonJS({
  "node_modules/yaml/dist/parse/lexer.js"(exports2) {
    "use strict";
    var cst = require_cst();
    function isEmpty(ch) {
      switch (ch) {
        case void 0:
        case " ":
        case "\n":
        case "\r":
        case "	":
          return true;
        default:
          return false;
      }
    }
    var hexDigits = new Set("0123456789ABCDEFabcdef");
    var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
    var flowIndicatorChars = new Set(",[]{}");
    var invalidAnchorChars = new Set(" ,[]{}\n\r	");
    var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
    var Lexer = class {
      constructor() {
        this.atEnd = false;
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        this.buffer = "";
        this.flowKey = false;
        this.flowLevel = 0;
        this.indentNext = 0;
        this.indentValue = 0;
        this.lineEndPos = null;
        this.next = null;
        this.pos = 0;
      }
      /**
       * Generate YAML tokens from the `source` string. If `incomplete`,
       * a part of the last line may be left as a buffer for the next call.
       *
       * @returns A generator of lexical tokens
       */
      *lex(source, incomplete = false) {
        if (source) {
          if (typeof source !== "string")
            throw TypeError("source is not a string");
          this.buffer = this.buffer ? this.buffer + source : source;
          this.lineEndPos = null;
        }
        this.atEnd = !incomplete;
        let next = this.next ?? "stream";
        while (next && (incomplete || this.hasChars(1)))
          next = yield* this.parseNext(next);
      }
      atLineEnd() {
        let i = this.pos;
        let ch = this.buffer[i];
        while (ch === " " || ch === "	")
          ch = this.buffer[++i];
        if (!ch || ch === "#" || ch === "\n")
          return true;
        if (ch === "\r")
          return this.buffer[i + 1] === "\n";
        return false;
      }
      charAt(n) {
        return this.buffer[this.pos + n];
      }
      continueScalar(offset) {
        let ch = this.buffer[offset];
        if (this.indentNext > 0) {
          let indent = 0;
          while (ch === " ")
            ch = this.buffer[++indent + offset];
          if (ch === "\r") {
            const next = this.buffer[indent + offset + 1];
            if (next === "\n" || !next && !this.atEnd)
              return offset + indent + 1;
          }
          return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
        }
        if (ch === "-" || ch === ".") {
          const dt = this.buffer.substr(offset, 3);
          if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
            return -1;
        }
        return offset;
      }
      getLine() {
        let end2 = this.lineEndPos;
        if (typeof end2 !== "number" || end2 !== -1 && end2 < this.pos) {
          end2 = this.buffer.indexOf("\n", this.pos);
          this.lineEndPos = end2;
        }
        if (end2 === -1)
          return this.atEnd ? this.buffer.substring(this.pos) : null;
        if (this.buffer[end2 - 1] === "\r")
          end2 -= 1;
        return this.buffer.substring(this.pos, end2);
      }
      hasChars(n) {
        return this.pos + n <= this.buffer.length;
      }
      setNext(state) {
        this.buffer = this.buffer.substring(this.pos);
        this.pos = 0;
        this.lineEndPos = null;
        this.next = state;
        return null;
      }
      peek(n) {
        return this.buffer.substr(this.pos, n);
      }
      *parseNext(next) {
        switch (next) {
          case "stream":
            return yield* this.parseStream();
          case "line-start":
            return yield* this.parseLineStart();
          case "block-start":
            return yield* this.parseBlockStart();
          case "doc":
            return yield* this.parseDocument();
          case "flow":
            return yield* this.parseFlowCollection();
          case "quoted-scalar":
            return yield* this.parseQuotedScalar();
          case "block-scalar":
            return yield* this.parseBlockScalar();
          case "plain-scalar":
            return yield* this.parsePlainScalar();
        }
      }
      *parseStream() {
        let line = this.getLine();
        if (line === null)
          return this.setNext("stream");
        if (line[0] === cst.BOM) {
          yield* this.pushCount(1);
          line = line.substring(1);
        }
        if (line[0] === "%") {
          let dirEnd = line.length;
          let cs = line.indexOf("#");
          while (cs !== -1) {
            const ch = line[cs - 1];
            if (ch === " " || ch === "	") {
              dirEnd = cs - 1;
              break;
            } else {
              cs = line.indexOf("#", cs + 1);
            }
          }
          while (true) {
            const ch = line[dirEnd - 1];
            if (ch === " " || ch === "	")
              dirEnd -= 1;
            else
              break;
          }
          const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
          yield* this.pushCount(line.length - n);
          this.pushNewline();
          return "stream";
        }
        if (this.atLineEnd()) {
          const sp = yield* this.pushSpaces(true);
          yield* this.pushCount(line.length - sp);
          yield* this.pushNewline();
          return "stream";
        }
        yield cst.DOCUMENT;
        return yield* this.parseLineStart();
      }
      *parseLineStart() {
        const ch = this.charAt(0);
        if (!ch && !this.atEnd)
          return this.setNext("line-start");
        if (ch === "-" || ch === ".") {
          if (!this.atEnd && !this.hasChars(4))
            return this.setNext("line-start");
          const s = this.peek(3);
          if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
            yield* this.pushCount(3);
            this.indentValue = 0;
            this.indentNext = 0;
            return s === "---" ? "doc" : "stream";
          }
        }
        this.indentValue = yield* this.pushSpaces(false);
        if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
          this.indentNext = this.indentValue;
        return yield* this.parseBlockStart();
      }
      *parseBlockStart() {
        const [ch0, ch1] = this.peek(2);
        if (!ch1 && !this.atEnd)
          return this.setNext("block-start");
        if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
          const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
          this.indentNext = this.indentValue + 1;
          this.indentValue += n;
          return "block-start";
        }
        return "doc";
      }
      *parseDocument() {
        yield* this.pushSpaces(true);
        const line = this.getLine();
        if (line === null)
          return this.setNext("doc");
        let n = yield* this.pushIndicators();
        switch (line[n]) {
          case "#":
            yield* this.pushCount(line.length - n);
          // fallthrough
          case void 0:
            yield* this.pushNewline();
            return yield* this.parseLineStart();
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel = 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            return "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "doc";
          case '"':
          case "'":
            return yield* this.parseQuotedScalar();
          case "|":
          case ">":
            n += yield* this.parseBlockScalarHeader();
            n += yield* this.pushSpaces(true);
            yield* this.pushCount(line.length - n);
            yield* this.pushNewline();
            return yield* this.parseBlockScalar();
          default:
            return yield* this.parsePlainScalar();
        }
      }
      *parseFlowCollection() {
        let nl, sp;
        let indent = -1;
        do {
          nl = yield* this.pushNewline();
          if (nl > 0) {
            sp = yield* this.pushSpaces(false);
            this.indentValue = indent = sp;
          } else {
            sp = 0;
          }
          sp += yield* this.pushSpaces(true);
        } while (nl + sp > 0);
        const line = this.getLine();
        if (line === null)
          return this.setNext("flow");
        if (indent !== -1 && indent < this.indentNext && line[0] !== "#" || indent === 0 && (line.startsWith("---") || line.startsWith("...")) && isEmpty(line[3])) {
          const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line[0] === "]" || line[0] === "}");
          if (!atFlowEndMarker) {
            this.flowLevel = 0;
            yield cst.FLOW_END;
            return yield* this.parseLineStart();
          }
        }
        let n = 0;
        while (line[n] === ",") {
          n += yield* this.pushCount(1);
          n += yield* this.pushSpaces(true);
          this.flowKey = false;
        }
        n += yield* this.pushIndicators();
        switch (line[n]) {
          case void 0:
            return "flow";
          case "#":
            yield* this.pushCount(line.length - n);
            return "flow";
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel += 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            this.flowKey = true;
            this.flowLevel -= 1;
            return this.flowLevel ? "flow" : "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "flow";
          case '"':
          case "'":
            this.flowKey = true;
            return yield* this.parseQuotedScalar();
          case ":": {
            const next = this.charAt(1);
            if (this.flowKey || isEmpty(next) || next === ",") {
              this.flowKey = false;
              yield* this.pushCount(1);
              yield* this.pushSpaces(true);
              return "flow";
            }
          }
          // fallthrough
          default:
            this.flowKey = false;
            return yield* this.parsePlainScalar();
        }
      }
      *parseQuotedScalar() {
        const quote = this.charAt(0);
        let end2 = this.buffer.indexOf(quote, this.pos + 1);
        if (quote === "'") {
          while (end2 !== -1 && this.buffer[end2 + 1] === "'")
            end2 = this.buffer.indexOf("'", end2 + 2);
        } else {
          while (end2 !== -1) {
            let n = 0;
            while (this.buffer[end2 - 1 - n] === "\\")
              n += 1;
            if (n % 2 === 0)
              break;
            end2 = this.buffer.indexOf('"', end2 + 1);
          }
        }
        const qb = this.buffer.substring(0, end2);
        let nl = qb.indexOf("\n", this.pos);
        if (nl !== -1) {
          while (nl !== -1) {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = qb.indexOf("\n", cs);
          }
          if (nl !== -1) {
            end2 = nl - (qb[nl - 1] === "\r" ? 2 : 1);
          }
        }
        if (end2 === -1) {
          if (!this.atEnd)
            return this.setNext("quoted-scalar");
          end2 = this.buffer.length;
        }
        yield* this.pushToIndex(end2 + 1, false);
        return this.flowLevel ? "flow" : "doc";
      }
      *parseBlockScalarHeader() {
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        let i = this.pos;
        while (true) {
          const ch = this.buffer[++i];
          if (ch === "+")
            this.blockScalarKeep = true;
          else if (ch > "0" && ch <= "9")
            this.blockScalarIndent = Number(ch) - 1;
          else if (ch !== "-")
            break;
        }
        return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
      }
      *parseBlockScalar() {
        let nl = this.pos - 1;
        let indent = 0;
        let ch;
        loop: for (let i2 = this.pos; ch = this.buffer[i2]; ++i2) {
          switch (ch) {
            case " ":
              indent += 1;
              break;
            case "\n":
              nl = i2;
              indent = 0;
              break;
            case "\r": {
              const next = this.buffer[i2 + 1];
              if (!next && !this.atEnd)
                return this.setNext("block-scalar");
              if (next === "\n")
                break;
            }
            // fallthrough
            default:
              break loop;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("block-scalar");
        if (indent >= this.indentNext) {
          if (this.blockScalarIndent === -1)
            this.indentNext = indent;
          else {
            this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
          }
          do {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = this.buffer.indexOf("\n", cs);
          } while (nl !== -1);
          if (nl === -1) {
            if (!this.atEnd)
              return this.setNext("block-scalar");
            nl = this.buffer.length;
          }
        }
        let i = nl + 1;
        ch = this.buffer[i];
        while (ch === " ")
          ch = this.buffer[++i];
        if (ch === "	") {
          while (ch === "	" || ch === " " || ch === "\r" || ch === "\n")
            ch = this.buffer[++i];
          nl = i - 1;
        } else if (!this.blockScalarKeep) {
          do {
            let i2 = nl - 1;
            let ch2 = this.buffer[i2];
            if (ch2 === "\r")
              ch2 = this.buffer[--i2];
            const lastChar = i2;
            while (ch2 === " ")
              ch2 = this.buffer[--i2];
            if (ch2 === "\n" && i2 >= this.pos && i2 + 1 + indent > lastChar)
              nl = i2;
            else
              break;
          } while (true);
        }
        yield cst.SCALAR;
        yield* this.pushToIndex(nl + 1, true);
        return yield* this.parseLineStart();
      }
      *parsePlainScalar() {
        const inFlow = this.flowLevel > 0;
        let end2 = this.pos - 1;
        let i = this.pos - 1;
        let ch;
        while (ch = this.buffer[++i]) {
          if (ch === ":") {
            const next = this.buffer[i + 1];
            if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
              break;
            end2 = i;
          } else if (isEmpty(ch)) {
            let next = this.buffer[i + 1];
            if (ch === "\r") {
              if (next === "\n") {
                i += 1;
                ch = "\n";
                next = this.buffer[i + 1];
              } else
                end2 = i;
            }
            if (next === "#" || inFlow && flowIndicatorChars.has(next))
              break;
            if (ch === "\n") {
              const cs = this.continueScalar(i + 1);
              if (cs === -1)
                break;
              i = Math.max(i, cs - 2);
            }
          } else {
            if (inFlow && flowIndicatorChars.has(ch))
              break;
            end2 = i;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("plain-scalar");
        yield cst.SCALAR;
        yield* this.pushToIndex(end2 + 1, true);
        return inFlow ? "flow" : "doc";
      }
      *pushCount(n) {
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos += n;
          return n;
        }
        return 0;
      }
      *pushToIndex(i, allowEmpty) {
        const s = this.buffer.slice(this.pos, i);
        if (s) {
          yield s;
          this.pos += s.length;
          return s.length;
        } else if (allowEmpty)
          yield "";
        return 0;
      }
      *pushIndicators() {
        let n = 0;
        loop: while (true) {
          switch (this.charAt(0)) {
            case "!":
              n += yield* this.pushTag();
              n += yield* this.pushSpaces(true);
              continue loop;
            case "&":
              n += yield* this.pushUntil(isNotAnchorChar);
              n += yield* this.pushSpaces(true);
              continue loop;
            case "-":
            // this is an error
            case "?":
            // this is an error outside flow collections
            case ":": {
              const inFlow = this.flowLevel > 0;
              const ch1 = this.charAt(1);
              if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
                if (!inFlow)
                  this.indentNext = this.indentValue + 1;
                else if (this.flowKey)
                  this.flowKey = false;
                n += yield* this.pushCount(1);
                n += yield* this.pushSpaces(true);
                continue loop;
              }
            }
          }
          break loop;
        }
        return n;
      }
      *pushTag() {
        if (this.charAt(1) === "<") {
          let i = this.pos + 2;
          let ch = this.buffer[i];
          while (!isEmpty(ch) && ch !== ">")
            ch = this.buffer[++i];
          return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
        } else {
          let i = this.pos + 1;
          let ch = this.buffer[i];
          while (ch) {
            if (tagChars.has(ch))
              ch = this.buffer[++i];
            else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) {
              ch = this.buffer[i += 3];
            } else
              break;
          }
          return yield* this.pushToIndex(i, false);
        }
      }
      *pushNewline() {
        const ch = this.buffer[this.pos];
        if (ch === "\n")
          return yield* this.pushCount(1);
        else if (ch === "\r" && this.charAt(1) === "\n")
          return yield* this.pushCount(2);
        else
          return 0;
      }
      *pushSpaces(allowTabs) {
        let i = this.pos - 1;
        let ch;
        do {
          ch = this.buffer[++i];
        } while (ch === " " || allowTabs && ch === "	");
        const n = i - this.pos;
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos = i;
        }
        return n;
      }
      *pushUntil(test) {
        let i = this.pos;
        let ch = this.buffer[i];
        while (!test(ch))
          ch = this.buffer[++i];
        return yield* this.pushToIndex(i, false);
      }
    };
    exports2.Lexer = Lexer;
  }
});

// node_modules/yaml/dist/parse/line-counter.js
var require_line_counter = __commonJS({
  "node_modules/yaml/dist/parse/line-counter.js"(exports2) {
    "use strict";
    var LineCounter = class {
      constructor() {
        this.lineStarts = [];
        this.addNewLine = (offset) => this.lineStarts.push(offset);
        this.linePos = (offset) => {
          let low = 0;
          let high = this.lineStarts.length;
          while (low < high) {
            const mid = low + high >> 1;
            if (this.lineStarts[mid] < offset)
              low = mid + 1;
            else
              high = mid;
          }
          if (this.lineStarts[low] === offset)
            return { line: low + 1, col: 1 };
          if (low === 0)
            return { line: 0, col: offset };
          const start2 = this.lineStarts[low - 1];
          return { line: low, col: offset - start2 + 1 };
        };
      }
    };
    exports2.LineCounter = LineCounter;
  }
});

// node_modules/yaml/dist/parse/parser.js
var require_parser = __commonJS({
  "node_modules/yaml/dist/parse/parser.js"(exports2) {
    "use strict";
    var node_process = require("process");
    var cst = require_cst();
    var lexer = require_lexer();
    function includesToken(list2, type) {
      for (let i = 0; i < list2.length; ++i)
        if (list2[i].type === type)
          return true;
      return false;
    }
    function findNonEmptyIndex(list2) {
      for (let i = 0; i < list2.length; ++i) {
        switch (list2[i].type) {
          case "space":
          case "comment":
          case "newline":
            break;
          default:
            return i;
        }
      }
      return -1;
    }
    function isFlowToken(token) {
      switch (token?.type) {
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "flow-collection":
          return true;
        default:
          return false;
      }
    }
    function getPrevProps(parent) {
      switch (parent.type) {
        case "document":
          return parent.start;
        case "block-map": {
          const it = parent.items[parent.items.length - 1];
          return it.sep ?? it.start;
        }
        case "block-seq":
          return parent.items[parent.items.length - 1].start;
        /* istanbul ignore next should not happen */
        default:
          return [];
      }
    }
    function getFirstKeyStartProps(prev) {
      if (prev.length === 0)
        return [];
      let i = prev.length;
      loop: while (--i >= 0) {
        switch (prev[i].type) {
          case "doc-start":
          case "explicit-key-ind":
          case "map-value-ind":
          case "seq-item-ind":
          case "newline":
            break loop;
        }
      }
      while (prev[++i]?.type === "space") {
      }
      return prev.splice(i, prev.length);
    }
    function arrayPushArray(target2, source) {
      if (source.length < 1e5)
        Array.prototype.push.apply(target2, source);
      else
        for (let i = 0; i < source.length; ++i)
          target2.push(source[i]);
    }
    function fixFlowSeqItems(fc) {
      if (fc.start.type === "flow-seq-start") {
        for (const it of fc.items) {
          if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
            if (it.key)
              it.value = it.key;
            delete it.key;
            if (isFlowToken(it.value)) {
              if (it.value.end)
                arrayPushArray(it.value.end, it.sep);
              else
                it.value.end = it.sep;
            } else
              arrayPushArray(it.start, it.sep);
            delete it.sep;
          }
        }
      }
    }
    var Parser = class {
      /**
       * @param onNewLine - If defined, called separately with the start position of
       *   each new line (in `parse()`, including the start of input).
       */
      constructor(onNewLine) {
        this.atNewLine = true;
        this.atScalar = false;
        this.indent = 0;
        this.offset = 0;
        this.onKeyLine = false;
        this.stack = [];
        this.source = "";
        this.type = "";
        this.lexer = new lexer.Lexer();
        this.onNewLine = onNewLine;
      }
      /**
       * Parse `source` as a YAML stream.
       * If `incomplete`, a part of the last line may be left as a buffer for the next call.
       *
       * Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
       *
       * @returns A generator of tokens representing each directive, document, and other structure.
       */
      *parse(source, incomplete = false) {
        if (this.onNewLine && this.offset === 0)
          this.onNewLine(0);
        for (const lexeme of this.lexer.lex(source, incomplete))
          yield* this.next(lexeme);
        if (!incomplete)
          yield* this.end();
      }
      /**
       * Advance the parser by the `source` of one lexical token.
       */
      *next(source) {
        this.source = source;
        if (node_process.env.LOG_TOKENS)
          console.log("|", cst.prettyToken(source));
        if (this.atScalar) {
          this.atScalar = false;
          yield* this.step();
          this.offset += source.length;
          return;
        }
        const type = cst.tokenType(source);
        if (!type) {
          const message = `Not a YAML token: ${source}`;
          yield* this.pop({ type: "error", offset: this.offset, message, source });
          this.offset += source.length;
        } else if (type === "scalar") {
          this.atNewLine = false;
          this.atScalar = true;
          this.type = "scalar";
        } else {
          this.type = type;
          yield* this.step();
          switch (type) {
            case "newline":
              this.atNewLine = true;
              this.indent = 0;
              if (this.onNewLine)
                this.onNewLine(this.offset + source.length);
              break;
            case "space":
              if (this.atNewLine && source[0] === " ")
                this.indent += source.length;
              break;
            case "explicit-key-ind":
            case "map-value-ind":
            case "seq-item-ind":
              if (this.atNewLine)
                this.indent += source.length;
              break;
            case "doc-mode":
            case "flow-error-end":
              return;
            default:
              this.atNewLine = false;
          }
          this.offset += source.length;
        }
      }
      /** Call at end of input to push out any remaining constructions */
      *end() {
        while (this.stack.length > 0)
          yield* this.pop();
      }
      get sourceToken() {
        const st = {
          type: this.type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
        return st;
      }
      *step() {
        const top = this.peek(1);
        if (this.type === "doc-end" && top?.type !== "doc-end") {
          while (this.stack.length > 0)
            yield* this.pop();
          this.stack.push({
            type: "doc-end",
            offset: this.offset,
            source: this.source
          });
          return;
        }
        if (!top)
          return yield* this.stream();
        switch (top.type) {
          case "document":
            return yield* this.document(top);
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return yield* this.scalar(top);
          case "block-scalar":
            return yield* this.blockScalar(top);
          case "block-map":
            return yield* this.blockMap(top);
          case "block-seq":
            return yield* this.blockSequence(top);
          case "flow-collection":
            return yield* this.flowCollection(top);
          case "doc-end":
            return yield* this.documentEnd(top);
        }
        yield* this.pop();
      }
      peek(n) {
        return this.stack[this.stack.length - n];
      }
      *pop(error) {
        const token = error ?? this.stack.pop();
        if (!token) {
          const message = "Tried to pop an empty stack";
          yield { type: "error", offset: this.offset, source: "", message };
        } else if (this.stack.length === 0) {
          yield token;
        } else {
          const top = this.peek(1);
          if (token.type === "block-scalar") {
            token.indent = "indent" in top ? top.indent : 0;
          } else if (token.type === "flow-collection" && top.type === "document") {
            token.indent = 0;
          }
          if (token.type === "flow-collection")
            fixFlowSeqItems(token);
          switch (top.type) {
            case "document":
              top.value = token;
              break;
            case "block-scalar":
              top.props.push(token);
              break;
            case "block-map": {
              const it = top.items[top.items.length - 1];
              if (it.value) {
                top.items.push({ start: [], key: token, sep: [] });
                this.onKeyLine = true;
                return;
              } else if (it.sep) {
                it.value = token;
              } else {
                Object.assign(it, { key: token, sep: [] });
                this.onKeyLine = !it.explicitKey;
                return;
              }
              break;
            }
            case "block-seq": {
              const it = top.items[top.items.length - 1];
              if (it.value)
                top.items.push({ start: [], value: token });
              else
                it.value = token;
              break;
            }
            case "flow-collection": {
              const it = top.items[top.items.length - 1];
              if (!it || it.value)
                top.items.push({ start: [], key: token, sep: [] });
              else if (it.sep)
                it.value = token;
              else
                Object.assign(it, { key: token, sep: [] });
              return;
            }
            /* istanbul ignore next should not happen */
            default:
              yield* this.pop();
              yield* this.pop(token);
          }
          if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
            const last = token.items[token.items.length - 1];
            if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
              if (top.type === "document")
                top.end = last.start;
              else
                top.items.push({ start: last.start });
              token.items.splice(-1, 1);
            }
          }
        }
      }
      *stream() {
        switch (this.type) {
          case "directive-line":
            yield { type: "directive", offset: this.offset, source: this.source };
            return;
          case "byte-order-mark":
          case "space":
          case "comment":
          case "newline":
            yield this.sourceToken;
            return;
          case "doc-mode":
          case "doc-start": {
            const doc = {
              type: "document",
              offset: this.offset,
              start: []
            };
            if (this.type === "doc-start")
              doc.start.push(this.sourceToken);
            this.stack.push(doc);
            return;
          }
        }
        yield {
          type: "error",
          offset: this.offset,
          message: `Unexpected ${this.type} token in YAML stream`,
          source: this.source
        };
      }
      *document(doc) {
        if (doc.value)
          return yield* this.lineEnd(doc);
        switch (this.type) {
          case "doc-start": {
            if (findNonEmptyIndex(doc.start) !== -1) {
              yield* this.pop();
              yield* this.step();
            } else
              doc.start.push(this.sourceToken);
            return;
          }
          case "anchor":
          case "tag":
          case "space":
          case "comment":
          case "newline":
            doc.start.push(this.sourceToken);
            return;
        }
        const bv = this.startBlockValue(doc);
        if (bv)
          this.stack.push(bv);
        else {
          yield {
            type: "error",
            offset: this.offset,
            message: `Unexpected ${this.type} token in YAML document`,
            source: this.source
          };
        }
      }
      *scalar(scalar) {
        if (this.type === "map-value-ind") {
          const prev = getPrevProps(this.peek(2));
          const start2 = getFirstKeyStartProps(prev);
          let sep;
          if (scalar.end) {
            sep = scalar.end;
            sep.push(this.sourceToken);
            delete scalar.end;
          } else
            sep = [this.sourceToken];
          const map = {
            type: "block-map",
            offset: scalar.offset,
            indent: scalar.indent,
            items: [{ start: start2, key: scalar, sep }]
          };
          this.onKeyLine = true;
          this.stack[this.stack.length - 1] = map;
        } else
          yield* this.lineEnd(scalar);
      }
      *blockScalar(scalar) {
        switch (this.type) {
          case "space":
          case "comment":
          case "newline":
            scalar.props.push(this.sourceToken);
            return;
          case "scalar":
            scalar.source = this.source;
            this.atNewLine = true;
            this.indent = 0;
            if (this.onNewLine) {
              let nl = this.source.indexOf("\n") + 1;
              while (nl !== 0) {
                this.onNewLine(this.offset + nl);
                nl = this.source.indexOf("\n", nl) + 1;
              }
            }
            yield* this.pop();
            break;
          /* istanbul ignore next should not happen */
          default:
            yield* this.pop();
            yield* this.step();
        }
      }
      *blockMap(map) {
        const it = map.items[map.items.length - 1];
        switch (this.type) {
          case "newline":
            this.onKeyLine = false;
            if (it.value) {
              const end2 = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end2) ? end2[end2.length - 1] : void 0;
              if (last?.type === "comment")
                end2?.push(this.sourceToken);
              else
                map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              it.start.push(this.sourceToken);
            }
            return;
          case "space":
          case "comment":
            if (it.value) {
              map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              if (this.atIndentedComment(it.start, map.indent)) {
                const prev = map.items[map.items.length - 2];
                const end2 = prev?.value?.end;
                if (Array.isArray(end2)) {
                  arrayPushArray(end2, it.start);
                  end2.push(this.sourceToken);
                  map.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
        }
        if (this.indent >= map.indent) {
          const atMapIndent = !this.onKeyLine && this.indent === map.indent;
          const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
          let start2 = [];
          if (atNextItem && it.sep && !it.value) {
            const nl = [];
            for (let i = 0; i < it.sep.length; ++i) {
              const st = it.sep[i];
              switch (st.type) {
                case "newline":
                  nl.push(i);
                  break;
                case "space":
                  break;
                case "comment":
                  if (st.indent > map.indent)
                    nl.length = 0;
                  break;
                default:
                  nl.length = 0;
              }
            }
            if (nl.length >= 2)
              start2 = it.sep.splice(nl[1]);
          }
          switch (this.type) {
            case "anchor":
            case "tag":
              if (atNextItem || it.value) {
                start2.push(this.sourceToken);
                map.items.push({ start: start2 });
                this.onKeyLine = true;
              } else if (it.sep) {
                it.sep.push(this.sourceToken);
              } else {
                it.start.push(this.sourceToken);
              }
              return;
            case "explicit-key-ind":
              if (!it.sep && !it.explicitKey) {
                it.start.push(this.sourceToken);
                it.explicitKey = true;
              } else if (atNextItem || it.value) {
                start2.push(this.sourceToken);
                map.items.push({ start: start2, explicitKey: true });
              } else {
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: [this.sourceToken], explicitKey: true }]
                });
              }
              this.onKeyLine = true;
              return;
            case "map-value-ind":
              if (it.explicitKey) {
                if (!it.sep) {
                  if (includesToken(it.start, "newline")) {
                    Object.assign(it, { key: null, sep: [this.sourceToken] });
                  } else {
                    const start3 = getFirstKeyStartProps(it.start);
                    this.stack.push({
                      type: "block-map",
                      offset: this.offset,
                      indent: this.indent,
                      items: [{ start: start3, key: null, sep: [this.sourceToken] }]
                    });
                  }
                } else if (it.value) {
                  map.items.push({ start: [], key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: start2, key: null, sep: [this.sourceToken] }]
                  });
                } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
                  const start3 = getFirstKeyStartProps(it.start);
                  const key2 = it.key;
                  const sep = it.sep;
                  sep.push(this.sourceToken);
                  delete it.key;
                  delete it.sep;
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: start3, key: key2, sep }]
                  });
                } else if (start2.length > 0) {
                  it.sep = it.sep.concat(start2, this.sourceToken);
                } else {
                  it.sep.push(this.sourceToken);
                }
              } else {
                if (!it.sep) {
                  Object.assign(it, { key: null, sep: [this.sourceToken] });
                } else if (it.value || atNextItem) {
                  map.items.push({ start: start2, key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: [], key: null, sep: [this.sourceToken] }]
                  });
                } else {
                  it.sep.push(this.sourceToken);
                }
              }
              this.onKeyLine = true;
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (atNextItem || it.value) {
                map.items.push({ start: start2, key: fs, sep: [] });
                this.onKeyLine = true;
              } else if (it.sep) {
                this.stack.push(fs);
              } else {
                Object.assign(it, { key: fs, sep: [] });
                this.onKeyLine = true;
              }
              return;
            }
            default: {
              const bv = this.startBlockValue(map);
              if (bv) {
                if (bv.type === "block-seq") {
                  if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
                    yield* this.pop({
                      type: "error",
                      offset: this.offset,
                      message: "Unexpected block-seq-ind on same line with key",
                      source: this.source
                    });
                    return;
                  }
                } else if (atMapIndent) {
                  map.items.push({ start: start2 });
                }
                this.stack.push(bv);
                return;
              }
            }
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *blockSequence(seq) {
        const it = seq.items[seq.items.length - 1];
        switch (this.type) {
          case "newline":
            if (it.value) {
              const end2 = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end2) ? end2[end2.length - 1] : void 0;
              if (last?.type === "comment")
                end2?.push(this.sourceToken);
              else
                seq.items.push({ start: [this.sourceToken] });
            } else
              it.start.push(this.sourceToken);
            return;
          case "space":
          case "comment":
            if (it.value)
              seq.items.push({ start: [this.sourceToken] });
            else {
              if (this.atIndentedComment(it.start, seq.indent)) {
                const prev = seq.items[seq.items.length - 2];
                const end2 = prev?.value?.end;
                if (Array.isArray(end2)) {
                  arrayPushArray(end2, it.start);
                  end2.push(this.sourceToken);
                  seq.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
          case "anchor":
          case "tag":
            if (it.value || this.indent <= seq.indent)
              break;
            it.start.push(this.sourceToken);
            return;
          case "seq-item-ind":
            if (this.indent !== seq.indent)
              break;
            if (it.value || includesToken(it.start, "seq-item-ind"))
              seq.items.push({ start: [this.sourceToken] });
            else
              it.start.push(this.sourceToken);
            return;
        }
        if (this.indent > seq.indent) {
          const bv = this.startBlockValue(seq);
          if (bv) {
            this.stack.push(bv);
            return;
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *flowCollection(fc) {
        const it = fc.items[fc.items.length - 1];
        if (this.type === "flow-error-end") {
          let top;
          do {
            yield* this.pop();
            top = this.peek(1);
          } while (top?.type === "flow-collection");
        } else if (fc.end.length === 0) {
          switch (this.type) {
            case "comma":
            case "explicit-key-ind":
              if (!it || it.sep)
                fc.items.push({ start: [this.sourceToken] });
              else
                it.start.push(this.sourceToken);
              return;
            case "map-value-ind":
              if (!it || it.value)
                fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              return;
            case "space":
            case "comment":
            case "newline":
            case "anchor":
            case "tag":
              if (!it || it.value)
                fc.items.push({ start: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                it.start.push(this.sourceToken);
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (!it || it.value)
                fc.items.push({ start: [], key: fs, sep: [] });
              else if (it.sep)
                this.stack.push(fs);
              else
                Object.assign(it, { key: fs, sep: [] });
              return;
            }
            case "flow-map-end":
            case "flow-seq-end":
              fc.end.push(this.sourceToken);
              return;
          }
          const bv = this.startBlockValue(fc);
          if (bv)
            this.stack.push(bv);
          else {
            yield* this.pop();
            yield* this.step();
          }
        } else {
          const parent = this.peek(2);
          if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
            yield* this.pop();
            yield* this.step();
          } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
            const prev = getPrevProps(parent);
            const start2 = getFirstKeyStartProps(prev);
            fixFlowSeqItems(fc);
            const sep = fc.end.splice(1, fc.end.length);
            sep.push(this.sourceToken);
            const map = {
              type: "block-map",
              offset: fc.offset,
              indent: fc.indent,
              items: [{ start: start2, key: fc, sep }]
            };
            this.onKeyLine = true;
            this.stack[this.stack.length - 1] = map;
          } else {
            yield* this.lineEnd(fc);
          }
        }
      }
      flowScalar(type) {
        if (this.onNewLine) {
          let nl = this.source.indexOf("\n") + 1;
          while (nl !== 0) {
            this.onNewLine(this.offset + nl);
            nl = this.source.indexOf("\n", nl) + 1;
          }
        }
        return {
          type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
      }
      startBlockValue(parent) {
        switch (this.type) {
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return this.flowScalar(this.type);
          case "block-scalar-header":
            return {
              type: "block-scalar",
              offset: this.offset,
              indent: this.indent,
              props: [this.sourceToken],
              source: ""
            };
          case "flow-map-start":
          case "flow-seq-start":
            return {
              type: "flow-collection",
              offset: this.offset,
              indent: this.indent,
              start: this.sourceToken,
              items: [],
              end: []
            };
          case "seq-item-ind":
            return {
              type: "block-seq",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: [this.sourceToken] }]
            };
          case "explicit-key-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start2 = getFirstKeyStartProps(prev);
            start2.push(this.sourceToken);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: start2, explicitKey: true }]
            };
          }
          case "map-value-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start2 = getFirstKeyStartProps(prev);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: start2, key: null, sep: [this.sourceToken] }]
            };
          }
        }
        return null;
      }
      atIndentedComment(start2, indent) {
        if (this.type !== "comment")
          return false;
        if (this.indent <= indent)
          return false;
        return start2.every((st) => st.type === "newline" || st.type === "space");
      }
      *documentEnd(docEnd) {
        if (this.type !== "doc-mode") {
          if (docEnd.end)
            docEnd.end.push(this.sourceToken);
          else
            docEnd.end = [this.sourceToken];
          if (this.type === "newline")
            yield* this.pop();
        }
      }
      *lineEnd(token) {
        switch (this.type) {
          case "comma":
          case "doc-start":
          case "doc-end":
          case "flow-seq-end":
          case "flow-map-end":
          case "map-value-ind":
            yield* this.pop();
            yield* this.step();
            break;
          case "newline":
            this.onKeyLine = false;
          // fallthrough
          case "space":
          case "comment":
          default:
            if (token.end)
              token.end.push(this.sourceToken);
            else
              token.end = [this.sourceToken];
            if (this.type === "newline")
              yield* this.pop();
        }
      }
    };
    exports2.Parser = Parser;
  }
});

// node_modules/yaml/dist/public-api.js
var require_public_api = __commonJS({
  "node_modules/yaml/dist/public-api.js"(exports2) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var errors = require_errors();
    var log = require_log();
    var identity = require_identity();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    function parseOptions(options) {
      const prettyErrors = options.prettyErrors !== false;
      const lineCounter$1 = options.lineCounter || prettyErrors && new lineCounter.LineCounter() || null;
      return { lineCounter: lineCounter$1, prettyErrors };
    }
    function parseAllDocuments(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      const docs = Array.from(composer$1.compose(parser$1.parse(source)));
      if (prettyErrors && lineCounter2)
        for (const doc of docs) {
          doc.errors.forEach(errors.prettifyError(source, lineCounter2));
          doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
        }
      if (docs.length > 0)
        return docs;
      return Object.assign([], { empty: true }, composer$1.streamInfo());
    }
    function parseDocument6(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      let doc = null;
      for (const _doc of composer$1.compose(parser$1.parse(source), true, source.length)) {
        if (!doc)
          doc = _doc;
        else if (doc.options.logLevel !== "silent") {
          doc.errors.push(new errors.YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
          break;
        }
      }
      if (prettyErrors && lineCounter2) {
        doc.errors.forEach(errors.prettifyError(source, lineCounter2));
        doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
      }
      return doc;
    }
    function parse8(src, reviver, options) {
      let _reviver = void 0;
      if (typeof reviver === "function") {
        _reviver = reviver;
      } else if (options === void 0 && reviver && typeof reviver === "object") {
        options = reviver;
      }
      const doc = parseDocument6(src, options);
      if (!doc)
        return null;
      doc.warnings.forEach((warning) => log.warn(doc.options.logLevel, warning));
      if (doc.errors.length > 0) {
        if (doc.options.logLevel !== "silent")
          throw doc.errors[0];
        else
          doc.errors = [];
      }
      return doc.toJS(Object.assign({ reviver: _reviver }, options));
    }
    function stringify3(value, replacer, options) {
      let _replacer = null;
      if (typeof replacer === "function" || Array.isArray(replacer)) {
        _replacer = replacer;
      } else if (options === void 0 && replacer) {
        options = replacer;
      }
      if (typeof options === "string")
        options = options.length;
      if (typeof options === "number") {
        const indent = Math.round(options);
        options = indent < 1 ? void 0 : indent > 8 ? { indent: 8 } : { indent };
      }
      if (value === void 0) {
        const { keepUndefined } = options ?? replacer ?? {};
        if (!keepUndefined)
          return void 0;
      }
      if (identity.isDocument(value) && !_replacer)
        return value.toString(options);
      return new Document.Document(value, _replacer, options).toString(options);
    }
    exports2.parse = parse8;
    exports2.parseAllDocuments = parseAllDocuments;
    exports2.parseDocument = parseDocument6;
    exports2.stringify = stringify3;
  }
});

// node_modules/yaml/dist/index.js
var require_dist = __commonJS({
  "node_modules/yaml/dist/index.js"(exports2) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var Schema = require_Schema();
    var errors = require_errors();
    var Alias = require_Alias();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var cst = require_cst();
    var lexer = require_lexer();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    var publicApi = require_public_api();
    var visit3 = require_visit();
    exports2.Composer = composer.Composer;
    exports2.Document = Document.Document;
    exports2.Schema = Schema.Schema;
    exports2.YAMLError = errors.YAMLError;
    exports2.YAMLParseError = errors.YAMLParseError;
    exports2.YAMLWarning = errors.YAMLWarning;
    exports2.Alias = Alias.Alias;
    exports2.isAlias = identity.isAlias;
    exports2.isCollection = identity.isCollection;
    exports2.isDocument = identity.isDocument;
    exports2.isMap = identity.isMap;
    exports2.isNode = identity.isNode;
    exports2.isPair = identity.isPair;
    exports2.isScalar = identity.isScalar;
    exports2.isSeq = identity.isSeq;
    exports2.Pair = Pair.Pair;
    exports2.Scalar = Scalar.Scalar;
    exports2.YAMLMap = YAMLMap.YAMLMap;
    exports2.YAMLSeq = YAMLSeq.YAMLSeq;
    exports2.CST = cst;
    exports2.Lexer = lexer.Lexer;
    exports2.LineCounter = lineCounter.LineCounter;
    exports2.Parser = parser.Parser;
    exports2.parse = publicApi.parse;
    exports2.parseAllDocuments = publicApi.parseAllDocuments;
    exports2.parseDocument = publicApi.parseDocument;
    exports2.stringify = publicApi.stringify;
    exports2.visit = visit3.visit;
    exports2.visitAsync = visit3.visitAsync;
  }
});

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => Mousa
});
module.exports = __toCommonJS(main_exports);

// src/adapters/obsidian/entry-snapshot.ts
var import_obsidian = require("obsidian");

// src/domain/morphology/agreement.ts
function checkAgreement(rule, modifier, head) {
  const shared = /* @__PURE__ */ new Map();
  const conflicts = [], unknown = [];
  for (const key2 of rule.features) {
    const left = modifier.values[key2], right = head.values[key2];
    if ([modifier, head].some((f) => f.conflicts.some((c) => c.feature === key2)))
      conflicts.push(key2);
    else if (!Object.hasOwn(modifier.values, key2) || !Object.hasOwn(head.values, key2) || !left.length || !right.length)
      unknown.push(key2);
    else {
      const common = left.filter((v) => right.includes(v));
      if (!common.length) conflicts.push(key2);
      else shared.set(key2, common);
    }
  }
  const status = conflicts.length ? "conflict" : unknown.length ? "unknown" : "compatible";
  return { status, shared: Object.fromEntries(shared), conflicts, unknown };
}
function agreementCandidates(rule, modifiers, heads) {
  return modifiers.flatMap(
    (left, modifier) => heads.map((right, head) => ({
      kind: "suggestion",
      modifier,
      head,
      ...checkAgreement(rule, left, right)
    }))
  );
}

// src/domain/schema/feature.ts
function checkId(value, location) {
  if (typeof value !== "string" || !/^[a-z][a-z0-9_-]*$/.test(value))
    throw new Error(`${location}\uFF1A\u65E0\u6548 ID ${String(value)}`);
}
var FeatureRegistry = class {
  constructor(languageId, features) {
    this.languageId = languageId;
    checkId(languageId, "\u8BED\u8A00\u5305");
    if (!features.length) throw new Error(`${languageId}\uFF1A\u7F3A\u5C11\u7279\u5F81`);
    for (const { id: id2, mode, values, optionalValue } of features) {
      checkId(id2, languageId);
      const path = `${languageId}.${id2}`;
      if (this.definitions.has(id2)) throw new Error(`${path}\uFF1A\u91CD\u590D\u7279\u5F81`);
      if (mode !== "enum" && mode !== "open")
        throw new Error(`${path}\uFF1A\u672A\u77E5\u53D6\u503C\u6A21\u5F0F`);
      if (mode === "enum" && !values.length)
        throw new Error(`${path}\uFF1A\u679A\u4E3E\u4E0D\u80FD\u4E3A\u7A7A`);
      const ids2 = /* @__PURE__ */ new Set();
      const copy = values.map(({ id: value }) => {
        checkId(value, path);
        if (ids2.has(value)) throw new Error(`${path}.${value}\uFF1A\u91CD\u590D\u53D6\u503C`);
        ids2.add(value);
        return Object.freeze({ id: value });
      });
      if (optionalValue !== void 0 && !ids2.has(optionalValue))
        throw Error(`${path}\uFF1A\u53EF\u6298\u53E0\u7684\u53D6\u503C\u672A\u5B9A\u4E49`);
      this.definitions.set(
        id2,
        Object.freeze({
          id: id2,
          mode,
          ...optionalValue ? { optionalValue } : {},
          values: Object.freeze(copy)
        })
      );
    }
  }
  languageId;
  definitions = /* @__PURE__ */ new Map();
  get(id2) {
    const result = this.definitions.get(id2);
    if (!result) throw new Error(`${this.languageId}.${id2}\uFF1A\u672A\u6CE8\u518C\u7684\u7279\u5F81`);
    return result;
  }
  /** 局部限制是语法约束而非显示偏好。隐藏双数不应改变这里返回的合法值。 */
  resolveAxis(axis2) {
    const feature = this.get(axis2.feature);
    const ids2 = axis2.allowedValues;
    if (ids2 === void 0) return feature;
    const path = `${this.languageId}.${axis2.feature}`;
    if (feature.mode === "open")
      throw new Error(`${path}\uFF1A\u5F00\u653E\u8F74\u4E0D\u80FD\u9650\u5B9A\u4E3A\u56FA\u5B9A\u679A\u4E3E`);
    if (!ids2.length || new Set(ids2).size !== ids2.length)
      throw new Error(`${path}\uFF1A\u5C40\u90E8\u7EA6\u675F\u4E3A\u7A7A\u6216\u91CD\u590D`);
    for (const id2 of ids2) {
      if (!feature.values.some((v) => v.id === id2))
        throw new Error(`${path}.${id2}\uFF1A\u672A\u5B9A\u4E49\u7684\u53D6\u503C`);
    }
    return Object.freeze({
      ...feature,
      values: Object.freeze(feature.values.filter((v) => ids2.includes(v.id)))
    });
  }
};

// src/domain/morphology/space.ts
function coordinateKey(at) {
  return JSON.stringify(
    Object.keys(at).sort().map((axis2) => [axis2, at[axis2]])
  );
}
var MorphologySpace = class {
  constructor(id2, template) {
    this.id = id2;
    this.template = template;
    if (!id2.trim()) throw new Error("\u7A7A\u95F4 ID \u4E0D\u80FD\u4E3A\u7A7A");
  }
  id;
  template;
  facts = /* @__PURE__ */ new Map();
  local = /* @__PURE__ */ new Map();
  get cells() {
    return [...this.facts.values()];
  }
  /** 新的开放值只属于本词条的这个空间，不能修改公共定义或给其他词增加一行。 */
  addValue(axisId, value) {
    const axis2 = this.template.axes.find((a) => a.id === axisId);
    if (!axis2 || axis2.mode !== "open") throw new Error(`${axisId}\uFF1A\u4E0D\u662F\u5F00\u653E\u8F74`);
    checkId(value, axisId);
    const ids2 = this.local.get(axisId) ?? /* @__PURE__ */ new Set();
    if (axis2.values.some((v) => v.id === value) || ids2.has(value))
      throw new Error(`${axisId}.${value}\uFF1A\u91CD\u590D\u53D6\u503C`);
    ids2.add(value);
    this.local.set(axisId, ids2);
  }
  get openValues() {
    return Object.fromEntries(
      [...this.local].map(([axis2, ids2]) => [axis2, [...ids2]])
    );
  }
  validate(at) {
    if (Object.keys(at).length !== this.template.axes.length)
      throw new Error(`${this.id}\uFF1A\u5750\u6807\u8F74\u6570\u91CF\u4E0D\u7B26`);
    for (const axis2 of this.template.axes) {
      const value = at[axis2.id];
      if (!Object.hasOwn(at, axis2.id) || typeof value !== "string" || !(axis2.values.some((v) => v.id === value) || this.local.get(axis2.id)?.has(value)))
        throw new Error(`${this.id}.${axis2.id}\uFF1A\u975E\u6CD5\u5750\u6807\u503C`);
    }
    if (!this.template.allows(at))
      throw Error(`${this.id}\uFF1A\u6A21\u677F\u4E0D\u5141\u8BB8\u8BE5\u7EC4\u5408 ${coordinateKey(at)}`);
  }
  get(at) {
    this.validate(at);
    return this.facts.get(coordinateKey(at));
  }
  /** 仅在事务草稿中校正已有事实。目标被占用时拒绝合并，未修改的拼写及说明随格位移动。 */
  correct(from, to, note, pattern) {
    const old = this.get(from);
    if (!old) throw Error("\u539F\u683C\u4F4D\u4E0D\u5B58\u5728");
    if (this.get(to) && coordinateKey(from) !== coordinateKey(to))
      throw Error("\u76EE\u6807\u683C\u4F4D\u5DF2\u6709\u8BCD\u5F62\uFF0C\u4E0D\u80FD\u8986\u76D6");
    const next = note === void 0 ? old.note : note.trim() || void 0;
    const spelling = pattern ?? old.pattern;
    if (!spelling.trim()) throw Error("\u8BCD\u5F62\u8868\u8FBE\u5F0F\u4E0D\u80FD\u4E3A\u7A7A");
    this.facts.delete(coordinateKey(from));
    this.record([{ coordinate: to, pattern: spelling, note: next }]);
  }
  /** 只供事务副本使用；跨笔记引用由调用方核对。局部异形的行号不重排，
   * 以免删除中间一行后其他异形的持久引用发生漂移。 */
  remove(at) {
    if (!this.get(at)) throw Error("\u8981\u6E05\u9664\u7684\u683C\u4F4D\u5DF2\u4E0D\u5B58\u5728");
    const init = this.template.initialization;
    if (init && at[init.axis] === init.value && this.facts.size > 1)
      throw Error("\u4ECD\u6709\u5F02\u5F62\uFF0C\u4E0D\u80FD\u5355\u72EC\u5220\u9664\u539F\u578B");
    this.facts.delete(coordinateKey(at));
    for (const [axis2, values] of this.local) {
      if (!this.cells.some((c) => c.coordinate[axis2] === at[axis2]))
        values.delete(at[axis2]);
      if (!values.size) this.local.delete(axis2);
    }
  }
  /** 批量选择同形格位时先校验全部输入，最后统一提交，后半段失败不能残留前半段。 */
  record(cells) {
    const pending = /* @__PURE__ */ new Map();
    for (const { coordinate: coordinate2, pattern, note } of cells) {
      this.validate(coordinate2);
      if (typeof pattern !== "string" || !pattern.trim())
        throw new Error("\u8BCD\u5F62\u8868\u8FBE\u5F0F\u4E0D\u80FD\u4E3A\u7A7A");
      const address = coordinateKey(coordinate2);
      if (pending.has(address) || this.facts.has(address))
        throw new Error(`${this.id}\uFF1A\u5750\u6807\u5DF2\u586B\u5199\uFF0C\u62D2\u7EDD\u8986\u76D6`);
      pending.set(
        address,
        Object.freeze({
          coordinate: Object.freeze({ ...coordinate2 }),
          pattern,
          ...note === void 0 ? {} : { note }
        })
      );
    }
    for (const [address, cell3] of pending) this.facts.set(address, cell3);
  }
};

// src/domain/morphology/effective-features.ts
function effectiveFeatures(properties, coordinate2, context2 = {}) {
  const values = /* @__PURE__ */ new Map();
  const conflicts = [];
  const unknown = [];
  for (const [id2, value] of Object.entries(properties))
    values.set(id2, typeof value === "string" ? [value] : [...value]);
  for (const source of ["coordinate", "context"]) {
    for (const [feature, requested] of Object.entries(
      source === "coordinate" ? coordinate2 : context2
    )) {
      const known = values.get(feature);
      if (!known && source === "context") unknown.push(feature);
      else if (known && !known.includes(requested))
        conflicts.push({ feature, source, known, requested });
      else values.set(feature, [requested]);
    }
  }
  return {
    values: Object.fromEntries(values),
    conflicts,
    unknown,
    compatible: !conflicts.length && !unknown.length
  };
}

// src/domain/morphology/form-index.ts
function referenceKey(ref) {
  return JSON.stringify([
    ref.lexemeId,
    ref.spaceId,
    coordinateKey(ref.coordinate)
  ]);
}
var FormIndex = class {
  constructor(entries, rules) {
    this.rules = rules;
    const ids2 = /* @__PURE__ */ new Set();
    for (const entry of entries) {
      if (entry.languagePack !== rules.languageId)
        throw Error(`${entry.id}\uFF1A\u8BED\u8A00\u5305\u4E0D\u5339\u914D`);
      if (ids2.has(entry.id)) throw Error(`${entry.id}\uFF1A\u91CD\u590D\u8BCD\u6761 ID`);
      ids2.add(entry.id);
      const spaces = /* @__PURE__ */ new Set();
      for (const space of entry.morphology) {
        if (spaces.has(space.id))
          throw Error(`${entry.id}\uFF1A\u91CD\u590D\u7A7A\u95F4 ID ${space.id}`);
        spaces.add(space.id);
        for (const cell3 of space.cells) {
          const fact = Object.freeze({
            lexemeId: entry.id,
            spaceId: space.id,
            coordinate: cell3.coordinate,
            entry,
            template: space.template,
            cell: cell3
          });
          this.facts.set(referenceKey(fact), fact);
          const groups = /* @__PURE__ */ new Map();
          for (const variant of rules.compile(cell3.pattern)) {
            const key2 = rules.key(variant.surface);
            const group = groups.get(key2) ?? [];
            group.push(variant);
            groups.set(key2, group);
          }
          if (!groups.size)
            throw Error(`${entry.id}/${space.id}\uFF1A\u65E0\u6CD5\u5C55\u5F00 ${cell3.pattern}`);
          for (const [key2, variants] of groups) {
            const hits = this.exact.get(key2) ?? [];
            hits.push({ fact, variants });
            this.exact.set(key2, hits);
          }
        }
      }
    }
  }
  rules;
  facts = /* @__PURE__ */ new Map();
  exact = /* @__PURE__ */ new Map();
  /** 语言层按规范拼写建立辅助索引，不暴露可写的倒排表。 */
  spellings() {
    return this.exact.keys();
  }
  get(ref) {
    return this.facts.get(referenceKey(ref));
  }
  lookup(surface) {
    return this.exact.get(this.rules.key(surface)) ?? [];
  }
  /** 不指定拼写时按事实查询；同一表达式展开出的多种写法不重复计数。 */
  query(filter = {}) {
    return [...this.facts.values()].filter(
      (fact) => effectiveFeatures(fact.entry.properties, fact.coordinate, filter).compatible
    );
  }
  /** 保留被上下文排除的原因，便于界面区分矛盾、缺证和真正的同形多解。 */
  analyze(surface, context2 = {}) {
    return this.lookup(surface).map((hit) => ({
      ...hit,
      features: effectiveFeatures(
        hit.fact.entry.properties,
        hit.fact.coordinate,
        context2
      )
    }));
  }
  /** 两个词位由调用方指定，不猜测句中距离或方向。空间所属词性由外部解析，
   * 不把多标签词条的第一词性强加给每个格位。保留候选及下标，供解释冲突使用。 */
  analyzePair(rule, modifier, head, owner) {
    const modifiers = this.analyze(modifier).filter(
      (h) => owner(h.fact) === rule.modifier
    );
    const heads = this.analyze(head).filter((h) => owner(h.fact) === rule.head);
    const suggestions = agreementCandidates(
      rule,
      modifiers.map((h) => h.features),
      heads.map((h) => h.features)
    );
    return { modifiers, heads, suggestions };
  }
};

// language-packs/grc/agreement.yaml
var agreement_default = "# \u7531\u8C03\u7528\u8005\u7ED9\u51FA\u5F85\u68C0\u9A8C\u7684\u4E24\u7AEF\uFF0C\u4E0D\u80FD\u628A\u7D27\u90BB\u5173\u7CFB\u5F53\u6210\u5DF2\u7ECF\u786E\u8BA4\u7684\u4FEE\u9970\u5173\u7CFB\u3002\r\n- id: adjective-noun\r\n  modifier: adjective\r\n  head: noun\r\n  features: [gender, number, case]\r\n";

// src/adapters/language-pack/agreement.ts
var import_yaml = __toESM(require_dist());

// src/adapters/yaml-fields.ts
function object(value, path, keys) {
  if (typeof value !== "object" || !value || Array.isArray(value))
    throw new Error(`${path}\uFF1A\u9700\u8981\u6620\u5C04`);
  for (const key2 of Object.keys(value))
    if (!keys.includes(key2)) throw new Error(`${path}.${key2}\uFF1A\u672A\u77E5\u5B57\u6BB5`);
  return value;
}
function list(value, path) {
  if (!Array.isArray(value)) throw new Error(`${path}\uFF1A\u9700\u8981\u5217\u8868`);
  return value;
}

// src/adapters/language-pack/agreement.ts
function loadAgreements(registry, text2) {
  const result = /* @__PURE__ */ new Map();
  for (const [i, value] of list((0, import_yaml.parse)(text2), "agreement.yaml").entries()) {
    const path = `agreement.yaml[${i}]`;
    const { id: id2, modifier, head, features } = object(value, path, [
      "id",
      "modifier",
      "head",
      "features"
    ]);
    checkId(id2, path);
    checkId(modifier, path);
    checkId(head, path);
    const parts = [registry.part(modifier), registry.part(head)];
    const keys = list(features, path).map((key2) => {
      checkId(key2, path);
      for (const part of parts) {
        if (!part.properties.some((p) => p.feature === key2) && !part.morphology.some((t) => t.axes.some((a) => a.id === key2)))
          throw Error(`${path}\uFF1A${part.id} \u65E0\u6CD5\u63D0\u4F9B ${key2}`);
      }
      return key2;
    });
    if (result.has(id2) || !keys.length || new Set(keys).size !== keys.length)
      throw Error(`${path}\uFF1A\u91CD\u590D\u89C4\u5219\u3001\u7A7A\u7279\u5F81\u6216\u91CD\u590D\u7279\u5F81`);
    result.set(
      id2,
      Object.freeze({ id: id2, modifier, head, features: Object.freeze(keys) })
    );
  }
  return result;
}

// src/languages/ancient-greek/pack.ts
var import_yaml5 = __toESM(require_dist());

// language-packs/grc/locales/editor.zh-CN.yaml
var editor_zh_CN_default = "# \u6B64\u5904\u4EC5\u4FDD\u5B58\u754C\u9762\u8BD1\u540D\u3002\u53EF\u9009\u9879\u53CA\u987A\u5E8F\u6765\u81EA pos.yaml\uFF0C\u4E0D\u4ECE\u672C\u8868\u53CD\u63A8\u5B9A\u4E49\u3002\r\nnoun: \u540D\u8BCD\r\nverb: \u52A8\u8BCD\r\nadjective: \u5F62\u5BB9\u8BCD\r\narticle: \u51A0\u8BCD\r\npronoun: \u4EE3\u8BCD\r\nnumeral: \u6570\u8BCD\r\npreposition: \u4ECB\u8BCD\r\nconjunction: \u8FDE\u8BCD\r\nadverb: \u526F\u8BCD\r\nparticle: \u5C0F\u54C1\u8BCD\r\ninterjection: \u611F\u53F9\u8BCD\r\nother: \u672A\u5206\u7C7B\r\nfinite-verb: \u9650\u5B9A\u52A8\u8BCD\r\ninfinitive: \u4E0D\u5B9A\u5F0F\r\nparticiple: \u5206\u8BCD\r\nnominal: \u540D\u8BCD\u53D8\u683C\r\ngendered-nominal: \u4E09\u6027\u53D8\u683C\r\ngendered-four-case: \u4E09\u6027\u56DB\u683C\r\nvariant: \u5F02\u5F62\r\n";

// language-packs/grc/manifest.yaml
var manifest_default = '# \u8FD9\u662F\u5B9A\u4E49\u517C\u5BB9\u7248\u672C\uFF0C\u4E0D\u662F\u63D2\u4EF6\u7248\u672C\u3002\u7FFB\u8BD1\u548C\u663E\u793A\u987A\u5E8F\u6539\u53D8\u65F6\u4E0D\u9700\u8981\u5347\u7EA7\u3002\r\nid: grc\r\nversion: "1"\r\n';

// language-packs/grc/features.yaml
var features_default = "# \u4EC5\u4FDD\u5B58\u7A33\u5B9A ID\u3002\u539F\u578B\u4E3A\u5171\u4EAB\u9884\u7F6E\u503C\uFF0C\u5176\u4F59\u5F02\u5F62 ID \u5F52\u5404\u81EA\u7684\u7A7A\u95F4\u5B9E\u4F8B\u3002\r\n- id: gender\r\n  mode: enum\r\n  values: [masculine, neuter, feminine]\r\n- id: case\r\n  mode: enum\r\n  values: [nominative, genitive, dative, accusative, vocative]\r\n- id: number\r\n  mode: enum\r\n  values: [singular, dual, plural]\r\n  # \u53EA\u5F71\u54CD\u7D27\u51D1\u8868\u683C\u7684\u663E\u793A\uFF0C\u7EDD\u4E0D\u80FD\u6539\u53D8\u5DF2\u4FDD\u5B58\u7684\u5408\u6CD5\u5750\u6807\u3002\r\n  optionalValue: dual\r\n- id: declension\r\n  mode: enum\r\n  values: [first, second, third, indeclinable]\r\n- id: tense\r\n  mode: enum\r\n  values: [present, imperfect, future, aorist, perfect, pluperfect, future-perfect]\r\n- id: voice\r\n  mode: enum\r\n  values: [active, middle, passive]\r\n- id: mood\r\n  mode: enum\r\n  values: [indicative, subjunctive, optative, imperative]\r\n- id: person\r\n  mode: enum\r\n  values: [first, second, third]\r\n- id: variant\r\n  mode: open\r\n  values: [lemma]\r\n";

// language-packs/grc/morphology.yaml
var morphology_default = "# \u8F74\u5B9A\u4E49\u5408\u6CD5\u53D6\u503C\uFF1Blayout \u662F\u6295\u5F71\u65B9\u5F0F\uFF1BanalysisOrder \u662F\u63CF\u8FF0\u987A\u5E8F\u3002\u4E09\u8005\u5747\u4E0D\u4EA7\u751F\u672A\u5B66\u7B54\u6848\u3002\r\n- id: variant\r\n  dimensions: [variant]\r\n  initialization: { axis: variant, value: lemma, source: lemma }\r\n  layout: { rows: variant }\r\n  analysisOrder: [variant]\r\n\r\n- id: nominal\r\n  dimensions: [case, number]\r\n  layout: { rows: case, columns: number }\r\n  analysisOrder: [case, number]\r\n\r\n# \u6027\u8F74\u59CB\u7EC8\u5355\u9009\u3002\u901A\u6027\u662F\u8BCD\u6761\u5C5E\u6027\u7684\u4E24\u4E2A\u503C\uFF0C\u4E0D\u662F\u7B2C\u56DB\u79CD\u683C\u4F4D\u3002\r\n- id: gendered-nominal\r\n  dimensions:\r\n    - gender\r\n    - case\r\n    - number\r\n  layout: { sections: [gender], rows: case, columns: number }\r\n  analysisOrder: [gender, case, number]\r\n\r\n- id: gendered-four-case\r\n  dimensions:\r\n    - gender\r\n    - { feature: case, allowedValues: [nominative, genitive, dative, accusative] }\r\n    - number\r\n  layout: { sections: [gender], rows: case, columns: number }\r\n  analysisOrder: [gender, case, number]\r\n\r\n# \u6709\u9650\u52A8\u8BCD\u6309\u524D\u4E09\u8F74\u5207\u7247\u3002\u4E0D\u5B9A\u5F0F\u4E0E\u5206\u8BCD\u662F\u53E6\u4E24\u4E2A\u7A7A\u95F4\uFF0C\u4E0D\u7528\u865A\u6784\u201C\u65E0\u4EBA\u79F0\u201D\u5360\u4F4D\u503C\u3002\r\n- id: finite-verb\r\n  dimensions: [tense, voice, mood, person, number]\r\n  layout: { formAxis: mood, slices: [tense, voice, mood], rows: person, columns: number }\r\n  # \u6BCF\u6761\u89C4\u5219\u5185\u5404\u8F74\u540C\u65F6\u547D\u4E2D\u624D\u6392\u9664\u3002\u5C06\u6765\u4ECD\u4FDD\u7559\u7948\u613F\u5F0F\uFF1B\u4E0D\u6839\u636E\u65F6\u6001\u5F3A\u63A8\u8BED\u6001\u3002\r\n  exclude:\r\n    - { tense: [imperfect, pluperfect], mood: [subjunctive, optative, imperative] }\r\n    - { tense: [future, future-perfect], mood: [subjunctive, imperative] }\r\n    - { mood: [imperative], person: [first] }\r\n  analysisOrder: [tense, voice, mood, person, number]\r\n\r\n- id: infinitive\r\n  dimensions: [tense, voice]\r\n  exclude: [{ tense: [imperfect, pluperfect] }]\r\n  layout: { rows: tense, columns: voice }\r\n  analysisOrder: [tense, voice]\r\n\r\n- id: participle\r\n  dimensions: [tense, voice, gender, case, number]\r\n  exclude: [{ tense: [imperfect, pluperfect] }]\r\n  layout: { slices: [tense, voice], sections: [gender], rows: case, columns: number }\r\n  analysisOrder: [tense, voice, gender, case, number]\r\n";

// language-packs/grc/pos.yaml
var pos_default = "# \u9009\u62E9\u8BCD\u6027\u65F6\uFF0C\u6309\u8FD9\u91CC\u7684\u987A\u5E8F\u542F\u7528\u9ED8\u8BA4\u7A7A\u95F4\u3002marker \u53EA\u6620\u5C04\u65E7\u6837\u5F0F\uFF0C\u4E0D\u53C2\u4E0E\u8BED\u6CD5\u5206\u6790\u3002\r\n- id: noun\r\n  # \u6BCF\u9879\u5BF9\u5E94\u4E00\u4E2A\u5355\u9009\u6309\u94AE\u6216\u4E0B\u62C9\u9879\u3002\u6700\u540E\u4E00\u9879\u662F\u4E00\u5BF9\u540C\u65F6\u6210\u7ACB\u7684\u503C\uFF0C\u4E0D\u662F\u4E24\u4E2A\u5F85\u9009\u7B54\u6848\u3002\r\n  properties:\r\n    - feature: gender\r\n      options: [masculine, neuter, feminine, [masculine, feminine]]\r\n    - declension\r\n  morphology: [nominal]\r\n- id: verb\r\n  morphology: [finite-verb, infinitive, participle]\r\n- id: adjective\r\n  marker: adj\r\n  morphology: [gendered-nominal]\r\n- id: article\r\n  morphology: [gendered-nominal]\r\n# \u4E0B\u9762\u4E24\u9879\u6CBF\u7528\u65E7\u5F55\u5165\u754C\u9762\u7684\u56DB\u683C\u5E03\u5C40\uFF0C\u4E0D\u4EE3\u8868\u6240\u6709\u4EE3\u8BCD\u6216\u6570\u8BCD\u90FD\u6709\u5B8C\u6574\u7684\u4E09\u6027\u53D8\u5316\u3002\r\n- id: pronoun\r\n  marker: pron\r\n  morphology: [gendered-four-case]\r\n- id: numeral\r\n  marker: number\r\n  morphology: [gendered-four-case]\r\n- id: preposition\r\n  marker: prep\r\n  morphology: [variant]\r\n- id: conjunction\r\n  marker: conj\r\n  morphology: [variant]\r\n- id: adverb\r\n  marker: adv\r\n  morphology: [variant]\r\n- id: particle\r\n  morphology: [variant]\r\n- id: interjection\r\n  marker: interj\r\n  morphology: [variant]\r\n- id: other\r\n  morphology: [variant]\r\n";

// language-packs/grc/locales/zh-CN.yaml
var zh_CN_default = 'gender: { name: \u6027 }\r\ngender.masculine: { name: \u9633\u6027, short: "\u9633" }\r\ngender.feminine: { name: \u9634\u6027, short: "\u9634" }\r\ngender.neuter: { name: \u4E2D\u6027, short: "\u4E2D" }\r\n# \u7EC4\u5408\u8BD1\u540D\u53EA\u5F71\u54CD\u5C55\u793A\uFF0C\u503C\u7684\u4E66\u5199\u987A\u5E8F\u4E0D\u5F71\u54CD\u5339\u914D\u3002\r\ngender.masculine+feminine: { name: \u901A\u6027, short: "\u901A" }\r\ncase: { name: \u683C }\r\ncase.nominative: { name: \u4E3B\u683C, short: "\u4E3B" }\r\ncase.genitive: { name: \u5C5E\u683C, short: "\u5C5E" }\r\ncase.dative: { name: \u4E0E\u683C, short: "\u4E0E" }\r\ncase.accusative: { name: \u5BBE\u683C, short: "\u5BBE" }\r\ncase.vocative: { name: \u547C\u683C, short: "\u547C" }\r\nnumber: { name: \u6570 }\r\nnumber.singular: { name: \u5355\u6570, short: "\u5355" }\r\nnumber.dual: { name: \u53CC\u6570, short: "\u53CC" }\r\nnumber.plural: { name: \u590D\u6570, short: "\u590D" }\r\ndeclension: { name: \u53D8\u683C\u6CD5 }\r\ndeclension.first: { name: \u7B2C\u4E00\u53D8\u683C\u6CD5, short: "\u4E00\u53D8" }\r\ndeclension.second: { name: \u7B2C\u4E8C\u53D8\u683C\u6CD5, short: "\u4E8C\u53D8" }\r\ndeclension.third: { name: \u7B2C\u4E09\u53D8\u683C\u6CD5, short: "\u4E09\u53D8" }\r\ndeclension.indeclinable: { name: \u4E0D\u53D8\u683C, short: "\u4E0D\u53D8" }\r\ntense: { name: \u65F6\u6001 }\r\ntense.present: { name: \u73B0\u5728, short: "\u73B0" }\r\ntense.imperfect: { name: \u672A\u5B8C\u6210\u8FC7\u53BB, short: "\u672A\u5B8C" }\r\ntense.future: { name: \u5C06\u6765, short: "\u5C06" }\r\ntense.aorist: { name: \u4E0D\u5B9A\u8FC7\u53BB, short: "\u4E0D\u5B9A\u8FC7" }\r\ntense.perfect: { name: \u5B8C\u6210, short: "\u5B8C" }\r\ntense.pluperfect: { name: \u8FC7\u53BB\u5B8C\u6210, short: "\u8FC7\u5B8C" }\r\ntense.future-perfect: { name: \u5C06\u6765\u5B8C\u6210, short: "\u5C06\u5B8C" }\r\nvoice: { name: \u8BED\u6001 }\r\nvoice.active: { name: \u4E3B\u52A8, short: "\u4E3B" }\r\nvoice.middle: { name: \u4E2D\u52A8, short: "\u4E2D" }\r\nvoice.passive: { name: \u88AB\u52A8, short: "\u88AB" }\r\nmood: { name: \u8BED\u6C14 }\r\nmood.indicative: { name: \u76F4\u9648\u5F0F, short: "\u76F4" }\r\nmood.subjunctive: { name: \u865A\u62DF\u5F0F, short: "\u865A" }\r\nmood.optative: { name: \u7948\u613F\u5F0F, short: "\u7948" }\r\nmood.imperative: { name: \u547D\u4EE4\u5F0F, short: "\u547D" }\r\nperson: { name: \u4EBA\u79F0 }\r\nperson.first: { name: \u7B2C\u4E00\u4EBA\u79F0, short: "\u4E00" }\r\nperson.second: { name: \u7B2C\u4E8C\u4EBA\u79F0, short: "\u4E8C" }\r\nperson.third: { name: \u7B2C\u4E09\u4EBA\u79F0, short: "\u4E09" }\r\nvariant: { name: \u5F02\u5F62 }\r\nvariant.lemma: { name: \u539F\u578B, short: "\u539F" }\r\n';

// src/adapters/language-pack/templates.ts
var import_yaml3 = __toESM(require_dist());

// src/domain/schema/combinations.ts
function compileCombinations(axes, rules, path) {
  const conditions = rules.map((rule, i) => {
    const entries = Object.entries(rule);
    if (!entries.length) throw Error(`${path}.exclude[${i}]\uFF1A\u4E0D\u80FD\u4F7F\u7528\u7A7A\u6761\u4EF6`);
    return entries.map(([key2, ids2]) => {
      const axis2 = axes.find((a) => a.id === key2);
      if (!axis2 || axis2.mode !== "enum" || !ids2.length || new Set(ids2).size !== ids2.length || ids2.some((id2) => !axis2.values.some((v) => v.id === id2)))
        throw Error(`${path}.exclude[${i}].${key2}\uFF1A\u8F74\u6216\u679A\u4E3E\u503C\u65E0\u6548\u3001\u4E3A\u7A7A\u6216\u91CD\u590D`);
      return { key: key2, ids: new Set(ids2), axis: axis2 };
    });
  });
  function allows(at) {
    let next;
    for (const rule of conditions) {
      if (rule.some(({ key: key2, ids: ids2 }) => Object.hasOwn(at, key2) && !ids2.has(at[key2])))
        continue;
      const missing = rule.find(({ key: key2 }) => !Object.hasOwn(at, key2));
      if (!missing) return false;
      next ??= missing.axis;
    }
    if (!next) return true;
    const axis2 = next;
    return axis2.values.some((v) => allows({ ...at, [axis2.id]: v.id }));
  }
  if (!allows({})) throw Error(`${path}.exclude\uFF1A\u6240\u6709\u7EC4\u5408\u5747\u88AB\u6392\u9664`);
  return allows;
}

// src/domain/schema/property.ts
function propertyKey(input) {
  const ids2 = typeof input === "string" ? [input] : input;
  if (!Array.isArray(ids2) || !ids2.length || ids2.some((id2) => typeof id2 !== "string") || new Set(ids2).size !== ids2.length)
    throw new Error("\u5C5E\u6027\u53D6\u503C\u4E3A\u7A7A\u3001\u91CD\u590D\u6216\u4E0D\u662F\u5B57\u7B26\u4E32");
  return JSON.stringify([...ids2].sort());
}
function resolveProperty(features, definition) {
  const { feature, required } = definition;
  const known = features.get(feature).values.map((v) => v.id);
  const options = definition.options ?? known;
  const path = `${features.languageId}.${feature}.options`;
  if (!options.length) throw new Error(`${path}\uFF1A\u9009\u9879\u4E0D\u80FD\u4E3A\u7A7A`);
  const seen = /* @__PURE__ */ new Set();
  const resolved = options.map((value) => {
    const key2 = propertyKey(value);
    if (seen.has(key2)) throw new Error(`${path}\uFF1A\u91CD\u590D\u9009\u9879 ${key2}`);
    seen.add(key2);
    const ids2 = typeof value === "string" ? [value] : value;
    const ordered = known.filter((id2) => ids2.includes(id2));
    if (ordered.length !== ids2.length)
      throw new Error(`${path}\uFF1A\u672A\u5B9A\u4E49\u7684\u503C ${key2}`);
    return ordered.length === 1 ? ordered[0] : Object.freeze(ordered);
  });
  return Object.freeze({ feature, required, options: Object.freeze(resolved) });
}
function matchOption(property2, value) {
  const key2 = propertyKey(value);
  const option = property2.options.find((item) => propertyKey(item) === key2);
  if (option === void 0)
    throw new Error(`${property2.feature}\uFF1A\u672A\u58F0\u660E\u7684\u9009\u9879 ${key2}`);
  return option;
}

// src/domain/schema/templates.ts
function unique(ids2, path) {
  for (const id2 of ids2) checkId(id2, path);
  if (new Set(ids2).size !== ids2.length) throw new Error(`${path}\uFF1A\u91CD\u590D\u5F15\u7528`);
}
function cover(ids2, axes, path) {
  unique(ids2, path);
  if (ids2.length !== axes.length || !axes.every((axis2) => ids2.includes(axis2)))
    throw new Error(`${path}\uFF1A\u5FC5\u987B\u4E14\u53EA\u80FD\u8986\u76D6 ${axes.join(", ")}`);
}
var TemplateRegistry = class {
  constructor(features, version, templates, parts) {
    this.features = features;
    this.version = version;
    if (!version.trim() || !templates.length || !parts.length)
      throw new Error("\u8BED\u8A00\u5305\u7F3A\u5C11\u517C\u5BB9\u7248\u672C\u3001\u5F62\u6001\u6A21\u677F\u6216\u8BCD\u6027");
    for (const input of templates) {
      const { id: id2, dimensions, layout, initialization, analysisOrder } = input;
      const path = `${features.languageId}.morphology.${id2}`;
      checkId(id2, path);
      if (this.templates.has(id2)) throw new Error(`${path}\uFF1A\u91CD\u590D\u6A21\u677F`);
      if (!dimensions.length) throw new Error(`${path}\uFF1A\u5F62\u6001\u7A7A\u95F4\u81F3\u5C11\u4E00\u7EF4`);
      const names = dimensions.map((d) => d.feature);
      unique(names, `${path}.dimensions`);
      const axes = dimensions.map((d) => features.resolveAxis(d));
      cover(
        [
          ...layout.slices,
          ...layout.sections,
          layout.rows,
          ...layout.columns === void 0 ? [] : [layout.columns]
        ],
        names,
        `${path}.layout`
      );
      cover(analysisOrder, names, `${path}.analysisOrder`);
      if (initialization && (initialization.source !== "lemma" || axes.length !== 1 || axes[0].id !== initialization.axis || !axes[0].values.some((v) => v.id === initialization.value)))
        throw new Error(`${path}.initialization\uFF1A\u5FC5\u987B\u7ED9\u51FA\u5B8C\u6574\u7684\u9884\u7F6E\u5750\u6807`);
      if (layout.formAxis && !layout.slices.includes(layout.formAxis))
        throw Error(`${path}.layout.formAxis\uFF1A\u5FC5\u987B\u662F\u5207\u7247\u8F74`);
      const allows = compileCombinations(axes, input.exclude ?? [], path);
      if (initialization && !allows({ [initialization.axis]: initialization.value }))
        throw Error(`${path}\uFF1A\u521D\u59CB\u5316\u5750\u6807\u88AB\u6392\u9664`);
      this.templates.set(
        id2,
        Object.freeze({
          id: id2,
          version,
          languageId: features.languageId,
          axes: Object.freeze(axes),
          allows,
          analysisOrder: Object.freeze([...analysisOrder]),
          layout: Object.freeze({
            ...layout,
            slices: Object.freeze([...layout.slices]),
            sections: Object.freeze([...layout.sections])
          }),
          initialization: initialization && Object.freeze({ ...initialization })
        })
      );
    }
    for (const { id: id2, properties, morphology: morphology2 } of parts) {
      const path = `${features.languageId}.pos.${id2}`;
      checkId(id2, path);
      if (this.parts.has(id2)) throw new Error(`${path}\uFF1A\u91CD\u590D\u8BCD\u6027`);
      if (!morphology2.length) throw new Error(`${path}\uFF1A\u5FC5\u987B\u7ED1\u5B9A\u5F62\u6001\u7A7A\u95F4`);
      unique(morphology2, `${path}.morphology`);
      unique(
        properties.map((p) => p.feature),
        `${path}.properties`
      );
      this.parts.set(
        id2,
        Object.freeze({
          id: id2,
          properties: Object.freeze(
            properties.map((p) => resolveProperty(features, p))
          ),
          morphology: Object.freeze(
            morphology2.map((name) => this.template(name))
          )
        })
      );
    }
  }
  features;
  version;
  templates = /* @__PURE__ */ new Map();
  parts = /* @__PURE__ */ new Map();
  template(id2) {
    const template = this.templates.get(id2);
    if (!template)
      throw new Error(`${this.features.languageId}.${id2}\uFF1A\u672A\u6CE8\u518C\u7684\u5F62\u6001\u6A21\u677F`);
    return template;
  }
  /** 读取旧实例必须核对语言和版本，不能按今天的词性默认值重新解释旧数据。 */
  resolveSaved(languageId, templateId, version) {
    if (this.features.languageId !== languageId || version !== this.version)
      throw new Error(
        `${languageId}.${templateId}@${version}\uFF1A\u7F3A\u5C11\u517C\u5BB9\u5B9A\u4E49\uFF0C\u7981\u6B62\u5199\u5165`
      );
    return this.template(templateId);
  }
  /** 按语言包声明顺序列出词性，界面不再维护另一份枚举。 */
  get partIds() {
    return [...this.parts.keys()];
  }
  part(id2) {
    const part = this.parts.get(id2);
    if (!part)
      throw new Error(`${this.features.languageId}.${id2}\uFF1A\u672A\u6CE8\u518C\u7684\u8BCD\u6027`);
    return part;
  }
};

// src/adapters/language-pack/features.ts
var import_yaml2 = __toESM(require_dist());
function loadFeatures(languageId, text2) {
  const rows2 = (0, import_yaml2.parse)(text2);
  if (!Array.isArray(rows2))
    throw new Error(`${languageId}/features.yaml\uFF1A\u9700\u8981\u5B9A\u4E49\u5217\u8868`);
  const features = rows2.map((row, index) => {
    const at = `${languageId}/features.yaml[${index}]`;
    if (!row || typeof row !== "object" || typeof row.id !== "string" || !["open", "enum"].includes(row.mode) || !Array.isArray(row.values) || Object.keys(row).some(
      (k) => !["id", "mode", "values", "optionalValue"].includes(k)
    ))
      throw new Error(`${at}\uFF1A\u5E94\u63D0\u4F9B id\u3001mode\u3001values \u4E09\u4E2A\u5B57\u6BB5\uFF0C\u53EF\u9009 optionalValue`);
    const values = row.values.map((id2) => {
      if (typeof id2 !== "string")
        throw new Error(`${at}\uFF1A\u53D6\u503C ID \u5FC5\u987B\u662F\u5B57\u7B26\u4E32`);
      return { id: id2 };
    });
    return {
      id: row.id,
      mode: row.mode,
      values,
      optionalValue: row.optionalValue
    };
  });
  return new FeatureRegistry(languageId, features);
}

// src/adapters/language-pack/templates.ts
function id(value, path) {
  checkId(value, path);
  return value;
}
function ids(value, path) {
  return list(value, path).map((v) => id(v, path));
}
function axis(input, path) {
  if (typeof input === "string") return { feature: id(input, path) };
  const row = object(input, path, ["feature", "allowedValues"]);
  return {
    feature: id(row.feature, path),
    allowedValues: row.allowedValues === void 0 ? void 0 : ids(row.allowedValues, path)
  };
}
function property(input, path) {
  if (typeof input === "string") return { feature: id(input, path) };
  const row = object(input, path, ["feature", "required", "options"]);
  if (row.required !== void 0 && typeof row.required !== "boolean")
    throw new Error(`${path}.required\uFF1A\u9700\u8981\u5E03\u5C14\u503C`);
  const options = row.options === void 0 ? void 0 : list(row.options, path).map(
    (v) => Array.isArray(v) ? ids(v, path) : id(v, path)
  );
  return { feature: id(row.feature, path), required: row.required, options };
}
function morphology(input, index) {
  const path = `morphology.yaml[${index}]`;
  const row = object(input, path, [
    "id",
    "dimensions",
    "layout",
    "initialization",
    "analysisOrder",
    "exclude"
  ]);
  const layout = object(row.layout, `${path}.layout`, [
    "rows",
    "columns",
    "slices",
    "formAxis",
    "sections"
  ]);
  let initialization;
  if (row.initialization !== void 0) {
    const init = object(row.initialization, `${path}.initialization`, [
      "axis",
      "value",
      "source"
    ]);
    if (init.source !== "lemma") throw new Error(`${path}\uFF1A\u672A\u77E5\u7684\u521D\u59CB\u5316\u6765\u6E90`);
    initialization = {
      axis: id(init.axis, path),
      value: id(init.value, path),
      source: init.source
    };
  }
  return {
    id: id(row.id, path),
    initialization,
    exclude: row.exclude === void 0 ? [] : list(row.exclude, `${path}.exclude`).map((item, i) => {
      const at = `${path}.exclude[${i}]`;
      const fields = object(item, at, Object.keys(item ?? {}));
      return Object.fromEntries(
        Object.entries(fields).map(([key2, value]) => [
          id(key2, at),
          ids(value, `${at}.${key2}`)
        ])
      );
    }),
    dimensions: list(row.dimensions, path).map(
      (v) => axis(v, `${path}.dimensions`)
    ),
    analysisOrder: ids(row.analysisOrder, `${path}.analysisOrder`),
    layout: {
      formAxis: layout.formAxis === void 0 ? void 0 : id(layout.formAxis, path),
      rows: id(layout.rows, path),
      columns: layout.columns === void 0 ? void 0 : id(layout.columns, path),
      slices: layout.slices === void 0 ? [] : ids(layout.slices, path),
      sections: layout.sections === void 0 ? [] : ids(layout.sections, path)
    }
  };
}
function loadTemplates(source) {
  const manifest = object((0, import_yaml3.parse)(source.manifest), "manifest.yaml", [
    "id",
    "version"
  ]);
  if (typeof manifest.version !== "string")
    throw new Error("manifest.yaml\uFF1A\u517C\u5BB9\u7248\u672C\u987B\u4E3A\u5B57\u7B26\u4E32");
  const features = loadFeatures(
    id(manifest.id, "manifest.yaml"),
    source.features
  );
  const templates = list((0, import_yaml3.parse)(source.morphology), "morphology.yaml").map(
    morphology
  );
  const markers2 = /* @__PURE__ */ new Map();
  const parts = list((0, import_yaml3.parse)(source.pos), "pos.yaml").map((input, index) => {
    const path = `pos.yaml[${index}]`;
    const row = object(input, path, [
      "id",
      "marker",
      "properties",
      "morphology"
    ]);
    const name = id(row.id, path);
    const marker = row.marker === void 0 ? name : id(row.marker, path);
    if (markers2.has(marker)) throw new Error(`${path}\uFF1A\u91CD\u590D\u6837\u5F0F\u6807\u8BC6 ${marker}`);
    markers2.set(marker, name);
    return {
      id: name,
      morphology: ids(row.morphology, path),
      properties: row.properties === void 0 ? [] : list(row.properties, path).map(
        (v) => property(v, `${path}.properties`)
      )
    };
  });
  return {
    registry: new TemplateRegistry(
      features,
      manifest.version,
      templates,
      parts
    ),
    markers: markers2
  };
}

// src/adapters/language-pack/labels.ts
var import_yaml4 = __toESM(require_dist());

// src/presentation/localization.ts
function labelKey(feature, values) {
  return values.length === 0 ? feature : `${feature}.${[...values].sort().join("+")}`;
}
function featureLabel(current, fallback, feature, value, compact = false) {
  const values = value === void 0 ? [] : typeof value === "string" ? [value] : value;
  if (value !== void 0 && !values.length) return "";
  const key2 = labelKey(feature, values);
  const label = current.get(key2) ?? fallback.get(key2);
  if (label) return compact ? label.short ?? label.name : label.name;
  if (values.length <= 1) return values[0] ?? feature;
  return values.map((id2) => featureLabel(current, fallback, feature, id2, compact)).join(" / ");
}

// src/adapters/language-pack/labels.ts
function loadLabels(registry, text2) {
  const source = (0, import_yaml4.parse)(text2);
  if (!source || typeof source !== "object" || Array.isArray(source))
    throw new Error("\u8BD1\u540D\u6587\u4EF6\u5E94\u4E3A\u952E\u503C\u8868");
  const result = /* @__PURE__ */ new Map();
  for (const [key2, label] of Object.entries(source)) {
    const [id2, value, extra] = key2.split(".");
    const feature = registry.get(id2);
    const values = value === void 0 ? [] : value.split("+");
    const normalized = labelKey(id2, values);
    if (extra !== void 0 || new Set(values).size !== values.length || values.some((item) => !feature.values.some((v) => v.id === item)))
      throw new Error(`${registry.languageId}.${key2}\uFF1A\u65E0\u6CD5\u8BC6\u522B\u7684\u7FFB\u8BD1\u952E`);
    if (!label || typeof label.name !== "string" || !label.name.trim() || label.short !== void 0 && (typeof label.short !== "string" || !label.short.trim()) || Object.keys(label).some((k) => k !== "name" && k !== "short"))
      throw new Error(`${key2}\uFF1A\u65E0\u6548\u7684\u663E\u793A\u540D\u79F0`);
    if (result.has(normalized)) throw new Error(`${key2}\uFF1A\u91CD\u590D\u7EC4\u5408\u8BD1\u540D`);
    result.set(
      normalized,
      Object.freeze({ name: label.name, short: label.short })
    );
  }
  return result;
}

// src/languages/ancient-greek/pack.ts
function load() {
  const { registry } = loadTemplates({ manifest: manifest_default, features: features_default, morphology: morphology_default, pos: pos_default });
  const names = new Map(Object.entries((0, import_yaml5.parse)(editor_zh_CN_default)));
  return {
    registry,
    agreements: loadAgreements(registry, agreement_default),
    name: (id2) => names.get(id2) ?? id2,
    labels: loadLabels(registry.features, zh_CN_default)
  };
}
var context;
function greekContext() {
  return context ??= load();
}

// src/domain/morphology/expand.ts
function expandSegments(segments) {
  let expanded = [
    { surface: "", steps: [] }
  ];
  for (const { text: text2, optional } of segments) {
    const included = expanded.map(({ surface, steps }) => ({
      surface: surface + text2,
      steps: optional ? [...steps, `\u53EF\u9009\u7EC4 ${text2}`] : steps
    }));
    expanded = optional ? [...expanded, ...included] : included;
  }
  return expanded;
}

// src/languages/ancient-greek/pattern-parser.ts
function* patterns(cell3) {
  for (const part of cell3.split(/[,，、/／]/)) {
    const source = part.trim().normalize("NFC");
    const body = source.replace(/\\?\*$/u, "");
    const segments = [];
    let count = 0, at = 0;
    for (const m of body.matchAll(
      /\(((?:\p{Script=Greek}\p{M}*)+)\)|((?:\p{Script=Greek}\p{M}*)+['’ʼ᾽᾿]?)/gu
    )) {
      if (m.index !== at) break;
      at += m[0].length;
      if (m[1] && ++count > 6) break;
      segments.push({ text: m[1] || m[2], optional: !!m[1] });
    }
    if (at === body.length && count <= 6 && segments.some((s) => !s.optional))
      yield { source, segments, enclitic: body !== source };
  }
}

// src/languages/ancient-greek/pattern-compiler.ts
function* compile(cell3) {
  for (const p of patterns(cell3)) {
    for (const { surface, steps } of expandSegments(p.segments)) {
      if (!/^(?:\p{Script=Greek}\p{M}*)+['’ʼ᾽᾿]?$/u.test(surface)) continue;
      const base = { pattern: p.source, surface, enclitic: p.enclitic, steps };
      yield base;
      if (!p.enclitic) continue;
      const nfd = surface.normalize("NFD");
      if (nfd.match(/[\u0300\u0301\u0342]/g)?.length === 1)
        yield {
          ...base,
          surface: nfd.replace(/[\u0300\u0301\u0342]/, "").normalize("NFC"),
          steps: [...steps, "\u540E\u9644\u5931\u91CD\u97F3"]
        };
    }
  }
}

// src/languages/ancient-greek/normalization.ts
var norm = (s) => s.trim().normalize("NFC");
var formKey = (s) => s.trim().normalize("NFD").toLowerCase().replace(/ς/g, "\u03C3").replace(/\u0300/g, "\u0301").normalize("NFC");
var accentGroup = (key2) => key2.normalize("NFD").replace(/[\u0301\u0342]/g, "").normalize("NFC");

// src/languages/ancient-greek/input.ts
function greekSpellings(pattern) {
  const keys = /* @__PURE__ */ new Set();
  for (const { surface } of compileGreek(pattern)) keys.add(formKey(surface));
  return keys;
}
function* compileGreek(pattern) {
  for (const part of pattern.split(/[,，、/／]/)) {
    const forms = [...compile(part)];
    if (!forms.length) throw Error(`\u65E0\u6548\u7684\u5E0C\u814A\u8BED\u8BCD\u5F62\uFF1A${part || "\u7A7A\u5206\u652F"}`);
    yield* forms;
  }
}

// src/languages/ancient-greek/context-resolver.ts
function hostForm(form) {
  const nfd = form.normalize("NFD");
  if (nfd.match(/[\u0300\u0301\u0342]/g)?.length !== 2) return;
  const pos = nfd.lastIndexOf("\u0301");
  if (pos < 0 || /[αεηιουω]/iu.test(nfd.slice(pos + 1))) return;
  const head = nfd.slice(0, pos);
  if (!/[αεηιουω]\p{M}*$/iu.test(head) || !/[\u0301\u0342]/.test(head)) return;
  return formKey(head + nfd.slice(pos + 1));
}

// src/languages/ancient-greek/structured-index.ts
var greekRules = {
  languageId: "grc",
  compile: compileGreek,
  key: formKey
};

// src/presentation/formatters/morphology.ts
function formatCoordinate(template, at, labels, compact = false) {
  return template.analysisOrder.map((axis2) => featureLabel(labels, labels, axis2, at[axis2], compact)).join(compact ? "" : " \xB7 ");
}

// src/adapters/markdown/word-records.ts
function records(raw) {
  const pattern = /^<!-- mousa:word (.+) -->(?:\r?\n|$)/gm;
  return [...raw.matchAll(pattern)].flatMap((m) => {
    try {
      const values = JSON.parse(m[1]);
      if (!Array.isArray(values) || values.length !== 4 && !(values.length === 5 && /^\d+$/.test(values[4])))
        return [];
      const [id2, ordinal, form, label] = values;
      if (typeof id2 === "string" && Number.isInteger(ordinal) && ordinal > 0 && typeof form === "string" && typeof label === "string")
        return [
          {
            id: id2,
            ordinal,
            form,
            label,
            sense: String(values[4] || ""),
            from: m.index,
            to: m.index + m[0].length
          }
        ];
    } catch {
    }
    return [];
  });
}
function sameOccurrence(id2, word) {
  return (r) => r.id === id2 && r.ordinal === word.ordinal && formKey(r.form) === formKey(word.form);
}

// src/adapters/markdown/origins.ts
function encodeOrigin(data) {
  return `<!-- mousa:first ${JSON.stringify(data).replace(/-->/g, "--\\u003e")} -->`;
}
function parseOrigin(text2) {
  try {
    const v = JSON.parse(text2);
    if (Array.isArray(v) && v.length === 5 && ["form", "sense"].includes(v[0]) && v.slice(1, 4).every((x) => typeof x === "string") && Number.isInteger(v[4]) && v[4] > 0)
      return v;
  } catch {
  }
}
function* originRecords(raw) {
  for (const m of raw.matchAll(/^<!-- mousa:first (.+) -->(?:\r?\n|$)/gm)) {
    const origin = parseOrigin(m[1]);
    if (origin) yield { origin, from: m.index, to: m.index + m[0].length };
  }
}

// src/adapters/markdown/senses.ts
function senses(raw) {
  const section = /^## 释义[ \t]*\r?\n([\s\S]*?)(?=^##? |^<!-- mousa:|$(?![\s\S]))/m.exec(
    raw
  );
  if (!section) return [];
  return [
    ...section[0].matchAll(
      /^\*\*(\d+)\*\*[ \t　]*释义[：:]([^\r\n]*)\r?\n英文释义[：:]([^\r\n]*?)\s*\^sense-(\d+)[ \t]*$/gm
    )
  ].map((m) => ({
    id: m[4],
    zh: m[2].replace(/<br\s*\/?>\s*$/i, "").trim(),
    en: m[3].trim(),
    from: section.index + m.index,
    length: m[0].length
  }));
}

// src/adapters/markdown/entry-references.ts
function verifyEntryReferences(raw, id2, data) {
  const refs = new Set(
    data.spaces.flatMap(
      (space) => space.cells.map(
        (cell3) => referenceKey({
          lexemeId: id2,
          spaceId: space.id,
          coordinate: cell3.coordinate
        })
      )
    )
  );
  const known = new Set(senses(raw).map((s) => s.id));
  const words = records(raw), origins = [...originRecords(raw)];
  if (words.length !== (raw.match(/^<!-- mousa:word\b/gm) ?? []).length || origins.length !== (raw.match(/^<!-- mousa:first\b/gm) ?? []).length)
    throw Error("\u5B58\u5728\u635F\u574F\u7684\u5386\u53F2\u8BB0\u5F55");
  for (const word of words)
    if (word.label && !refs.has(word.label) || word.sense && !known.has(word.sense))
      throw Error("\u5386\u53F2\u8BCD\u6B21\u5F15\u7528\u5931\u6548");
  for (const {
    origin: [kind, key2]
  } of origins)
    if (!(kind === "form" ? refs : known).has(key2))
      throw Error("\u9996\u89C1\u8BB0\u5F55\u5F15\u7528\u5931\u6548");
}

// src/application/workspace-morphology.ts
function workspaceSpace(registry, part, templateId) {
  const template = registry.part(part).morphology.find((t) => t.id === templateId);
  if (!template) throw Error(`${part} \u672A\u7ED1\u5B9A\u6A21\u677F ${templateId}`);
  return new MorphologySpace(`pos:${part}:${templateId}`, template);
}
function workspaceOwner(registry, space) {
  if (!space.id.startsWith("pos:")) return void 0;
  const part = space.id.split(":")[1];
  if (workspaceSpace(registry, part, space.template.id).id !== space.id)
    throw Error(`\u8BCD\u6027\u4E0E\u7A7A\u95F4\u8EAB\u4EFD\u4E0D\u4E00\u81F4\uFF1A${space.id}`);
  return part;
}

// src/adapters/markdown/morphology-codec.ts
var import_yaml6 = __toESM(require_dist());
function text(value, at) {
  if (typeof value !== "string" || !value.trim())
    throw Error(`${at}\uFF1A\u9700\u8981\u975E\u7A7A\u5B57\u7B26\u4E32`);
  return value;
}
function mapping(value, at) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error(`${at}\uFF1A\u9700\u8981\u6620\u5C04`);
  return value;
}
function coordinate(value, at) {
  return Object.fromEntries(
    Object.entries(mapping(value, at)).map(([axis2, item]) => [
      axis2,
      text(item, `${at}.${axis2}`)
    ])
  );
}
function cell(input, at) {
  const row = object(input, at, ["coordinate", "pattern", "note"]);
  if (row.note !== void 0 && typeof row.note !== "string")
    throw Error(`${at}.note\uFF1A\u9700\u8981\u6587\u672C`);
  if (row.pattern === "\u2014") throw Error(`${at}\uFF1A\u6682\u4E0D\u652F\u6301\u4E0D\u9002\u7528\u6807\u8BB0`);
  return {
    coordinate: coordinate(row.coordinate, `${at}.coordinate`),
    pattern: text(row.pattern, `${at}.pattern`),
    note: row.note
  };
}
function decodeMorphology(source, registry) {
  const doc = (0, import_yaml6.parseDocument)(source, { strict: true, uniqueKeys: true });
  const issue = doc.errors[0] ?? doc.warnings[0];
  if (issue) throw Error(`\u5F62\u6001 YAML\uFF1A${issue.message}`);
  (0, import_yaml6.visit)(doc, (_, node) => {
    if ((0, import_yaml6.isPair)(node) && (!(0, import_yaml6.isScalar)(node.key) || typeof node.key.value !== "string"))
      throw Error("\u5F62\u6001\u6570\u636E\u5B57\u6BB5\u540D\u5FC5\u987B\u4E3A\u6587\u672C");
    if ((0, import_yaml6.isAlias)(node)) throw Error("\u5F62\u6001\u6570\u636E\u4E0D\u5141\u8BB8 YAML \u522B\u540D");
  });
  const root = object(doc.toJS({ maxAliasCount: 0 }), "\u5F62\u6001\u5757", [
    "schema",
    "spaces",
    "views"
  ]);
  if (root.schema !== 1) throw Error("\u4E0D\u652F\u6301\u7684\u5F62\u6001\u6570\u636E\u7248\u672C\uFF0C\u8BF7\u4FDD\u7559\u539F\u6587");
  const byId = /* @__PURE__ */ new Map();
  for (const [index, input] of list(root.spaces, "spaces").entries()) {
    const at = `spaces[${index}]`;
    const row = object(input, at, [
      "id",
      "templateId",
      "templateVersion",
      "openValues",
      "cells"
    ]);
    const id2 = text(row.id, `${at}.id`);
    if (byId.has(id2)) throw Error(`${at}\uFF1A\u91CD\u590D\u7A7A\u95F4 ${id2}`);
    const template = registry.resolveSaved(
      registry.features.languageId,
      text(row.templateId, `${at}.templateId`),
      text(row.templateVersion, `${at}.templateVersion`)
    );
    const space = new MorphologySpace(id2, template);
    if (row.openValues !== void 0) {
      for (const [axis2, values] of Object.entries(
        mapping(row.openValues, `${at}.openValues`)
      )) {
        const ids2 = list(values, `${at}.openValues.${axis2}`);
        if (!ids2.length)
          throw Error(`${at}.openValues.${axis2}\uFF1A\u5C40\u90E8\u503C\u5217\u8868\u4E3A\u7A7A`);
        for (const value of ids2) space.addValue(axis2, text(value, axis2));
      }
    }
    space.record(
      list(row.cells, `${at}.cells`).map(
        (c, i) => cell(c, `${at}.cells[${i}]`)
      )
    );
    byId.set(id2, space);
  }
  if (!byId.size) throw Error("\u5F62\u6001\u5757\u81F3\u5C11\u9700\u8981\u4E00\u4E2A\u7A7A\u95F4");
  const spaces = [...byId.values()];
  if (root.views === void 0) return { spaces };
  const views = Object.fromEntries(
    Object.entries(mapping(root.views, "views")).map(([name, refs]) => {
      text(name, "\u89C6\u56FE\u540D");
      return [
        name,
        list(refs, `views.${name}`).map((ref, i) => {
          const at = `views.${name}[${i}]`;
          const row = object(ref, at, ["spaceId", "coordinate"]);
          const spaceId = text(row.spaceId, at);
          const space = byId.get(spaceId);
          if (!space) throw Error(`${at}\uFF1A\u5F15\u7528\u4E86\u4E0D\u5B58\u5728\u7684\u7A7A\u95F4 ${spaceId}`);
          const position = coordinate(row.coordinate, at);
          space.get(position);
          return { spaceId, coordinate: position };
        })
      ];
    })
  );
  return { spaces, views };
}
function encodeMorphology(data, registry) {
  const spaces = data.spaces.map((space) => {
    const {
      id: templateId,
      languageId,
      version: templateVersion
    } = space.template;
    registry.resolveSaved(languageId, templateId, templateVersion);
    const openValues = space.openValues;
    return {
      id: space.id,
      templateId,
      templateVersion,
      ...Object.keys(openValues).length ? { openValues } : {},
      cells: space.cells
    };
  });
  const result = (0, import_yaml6.stringify)(
    { schema: 1, spaces, views: data.views },
    { aliasDuplicateObjects: false, lineWidth: 0, blockQuote: false }
  );
  decodeMorphology(result, registry);
  return result;
}

// src/adapters/markdown/morphology-block.ts
var import_yaml7 = __toESM(require_dist());
var morphologyLanguage = "mousa-morphology";
function locateMorphology(raw) {
  if (!raw.includes(morphologyLanguage)) return;
  let active;
  let result;
  let header = false, comment = "";
  for (const match of raw.matchAll(/^([^\r\n]*)(\r\n|\n|$)/gm)) {
    const pos = match.index;
    const line = pos === 0 ? match[1].replace(/^\uFEFF/, "") : match[1];
    if (active) {
      const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
      if (close && close[1][0] === active.char && close[1].length >= active.length) {
        if (active.data)
          result = { from: active.from, to: pos, newline: active.newline };
        active = void 0;
      }
      continue;
    }
    if (pos === 0 && /^---\s*$/.test(line)) {
      header = true;
      continue;
    }
    if (header) {
      if (/^(---|\.\.\.)\s*$/.test(line)) header = false;
      continue;
    }
    if (comment) {
      if (line.includes(comment)) comment = "";
      continue;
    }
    const trimmed = line.trimStart();
    const end2 = trimmed.startsWith("<!--") ? "-->" : trimmed.startsWith("%%") ? "%%" : "";
    if (end2) {
      if (!trimmed.slice(2).includes(end2)) comment = end2;
      continue;
    }
    const open = /^( {0,3})(`{3,}|~{3,})(.*)$/.exec(line);
    if (!open || open[2][0] === "`" && open[3].includes("`")) continue;
    const info = open[3].trim();
    const data = info.split(/\s+/)[0] === morphologyLanguage;
    if (data && (open[1] || info !== morphologyLanguage))
      throw Error("\u5F62\u6001\u5757\u987B\u9876\u683C\uFF0C\u56F4\u680F\u540E\u4EC5\u5199 mousa-morphology");
    if (data && result) throw Error("\u5B58\u5728\u591A\u4E2A\u5F62\u6001\u5757\uFF0C\u62D2\u7EDD\u9009\u62E9\u5176\u4E2D\u4E00\u4E2A\u5199\u5165");
    active = {
      char: open[2][0],
      length: open[2].length,
      data,
      from: pos + match[0].length,
      newline: match[2]
    };
  }
  if (active?.data) throw Error("\u5F62\u6001\u5757\u6CA1\u6709\u95ED\u5408");
  return result;
}
function readMorphology(raw, registry) {
  const block = locateMorphology(raw);
  return block && decodeMorphology(raw.slice(block.from, block.to), registry);
}
function createMorphologyBlock(data, registry, newline = "\n") {
  const source = encodeMorphology(data, registry).replace(/\n/g, newline);
  return "```" + morphologyLanguage + newline + source + "```";
}
function editMorphology(snapshot, current, registry, edit) {
  if (snapshot !== current) throw Error("\u7B14\u8BB0\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00\u540E\u518D\u4FDD\u5B58");
  const block = locateMorphology(current);
  if (!block) throw Error("\u627E\u4E0D\u5230\u5F62\u6001\u5757\uFF0C\u4E0D\u80FD\u81EA\u52A8\u8F6C\u6362\u65E7\u7B14\u8BB0\u6216\u91CD\u5EFA\u4E22\u5931\u7684\u6570\u636E");
  const old = current.slice(block.from, block.to);
  const decoded = decodeMorphology(old, registry);
  const draft = { ...decoded, spaces: [...decoded.spaces] };
  const before = encodeMorphology(draft, registry);
  const outcome = edit(draft);
  if (outcome instanceof Promise) throw Error("\u5F62\u6001\u7F16\u8F91\u5FC5\u987B\u540C\u6B65\u5B8C\u6210");
  const after = encodeMorphology(draft, registry);
  if (before === after) return current;
  const doc = (0, import_yaml7.parseDocument)(old);
  let annotated = !!(doc.comment || doc.commentBefore);
  (0, import_yaml7.visit)(doc, (_, node) => {
    if (node && typeof node === "object" && ("comment" in node && node.comment || "commentBefore" in node && node.commentBefore))
      annotated = true;
  });
  if (annotated)
    throw Error("\u5F62\u6001\u5757\u5185\u6709 YAML \u6CE8\u91CA\uFF0C\u8BF7\u5148\u79FB\u5165 note \u6216\u6B63\u6587\uFF0C\u672A\u6539\u5199\u539F\u6587");
  return current.slice(0, block.from) + after.replace(/\n/g, block.newline) + current.slice(block.to);
}
var hasEntryIdentity = (raw) => /^<!-- mousa:id\b/m.test(raw);
function hasStructuredMarkers(raw) {
  if (hasEntryIdentity(raw)) return true;
  try {
    return !!locateMorphology(raw);
  } catch {
    return true;
  }
}

// src/adapters/markdown/workspace-body.ts
function workspaceBody(raw, registry) {
  const range = locateMorphology(raw);
  const morphology2 = range && decodeMorphology(raw.slice(range.from, range.to), registry);
  const newline = raw.includes("\r\n") ? "\r\n" : "\n";
  const spans = [
    ...originRecords(raw),
    ...records(raw)
  ];
  const identities = [
    ...raw.matchAll(/^<!-- mousa:id ([a-zA-Z0-9-]+) -->(?:\r?\n|$)/gm)
  ];
  if (identities.length > 1 || identities.length !== (raw.match(/^<!-- mousa:id\b/gm) ?? []).length)
    throw Error("\u5DE5\u4F5C\u53F0\u8BCD\u6761 ID \u635F\u574F\u6216\u91CD\u590D");
  const identity = identities[0];
  if (identity)
    spans.push({
      from: identity.index,
      to: identity.index + identity[0].length
    });
  if (range) {
    const from = raw.lastIndexOf("\n", range.from - range.newline.length - 1) + 1;
    const eol = raw.indexOf("\n", range.to);
    spans.push({ from, to: eol < 0 ? raw.length : eol + 1 });
  }
  if (spans.length !== (raw.match(/^<!-- mousa:(?:id|first|word)\b/gm) ?? []).length + Number(!!range))
    throw Error("\u673A\u5668\u8BB0\u5F55\u635F\u574F\uFF0C\u4E0D\u80FD\u81EA\u52A8\u6574\u7406");
  const ordered = spans.sort((a, b) => a.from - b.from);
  if (ordered.length) {
    const starts = new Set(ordered.map((x) => x.from));
    let fence = "", comment = "", header = false;
    for (const line of raw.matchAll(/^([^\r\n]*)(?:\r?\n|$)/gm)) {
      const text2 = line[1];
      if (starts.has(line.index) && (fence || comment || header))
        throw Error("\u56F4\u680F\u6216\u5C5E\u6027\u906E\u853D\u673A\u5668\u8BB0\u5F55\uFF0C\u8BF7\u5148\u6838\u5BF9");
      if (!line.index && /^\uFEFF?---[ \t]*$/.test(text2)) {
        header = true;
        continue;
      }
      if (header) {
        if (/^(?:---|\.\.\.)[ \t]*$/.test(text2)) header = false;
        continue;
      }
      if (fence) {
        if (new RegExp(`^ {0,3}${fence[0]}{${fence.length},}\\s*$`).test(text2))
          fence = "";
        continue;
      }
      if (comment) {
        if (text2.includes(comment)) comment = "";
        continue;
      }
      fence = /^ {0,3}(`{3,}|~{3,})/.exec(text2)?.[1] ?? "";
      if (!fence && /^\s*<!--/.test(text2) && !text2.includes("-->"))
        comment = "-->";
      if (!fence && /^\s*%%/.test(text2) && !text2.trimStart().slice(2).includes("%%"))
        comment = "%%";
    }
  }
  let body = "", tail = "", cursor = 0;
  for (const span of ordered) {
    if (span.from < cursor) throw Error("\u673A\u5668\u8BB0\u5F55\u533A\u95F4\u91CD\u53E0");
    const gap = raw.slice(cursor, span.from);
    if (tail && !gap.trim()) tail += gap;
    else body += gap;
    tail += raw.slice(span.from, span.to);
    cursor = span.to;
  }
  const rest = raw.slice(cursor);
  if (tail && !rest.trim()) tail += rest;
  else body += rest;
  return {
    body,
    identity: identity?.[1],
    morphology: morphology2,
    join(edited, current) {
      if (current !== raw) throw Error("\u539F\u6587\u5DF2\u7ECF\u53D8\u5316\uFF0C\u8BF7\u4FDD\u7559\u8349\u7A3F\u5E76\u91CD\u65B0\u6838\u5BF9");
      if (edited === body && body + tail === raw) return raw;
      if (/^<!-- mousa:id\b/m.test(edited) || locateMorphology(edited) || records(edited).length || [...originRecords(edited)].length)
        throw Error("\u6B63\u6587\u4E2D\u51FA\u73B0\u989D\u5916\u7684\u673A\u5668\u8BB0\u5F55");
      const joined = edited + (tail && edited && !edited.endsWith("\n") ? newline : "") + tail;
      if (range && !locateMorphology(joined))
        throw Error("\u65B0\u6B63\u6587\u906E\u853D\u4E86\u5F62\u6001\u5757\uFF0C\u8BF7\u68C0\u67E5\u56F4\u680F\u548C\u5C5E\u6027");
      if (tail && joined !== raw) {
        const check = workspaceBody(joined, registry);
        if (check.body !== edited + (edited && !edited.endsWith("\n") ? newline : ""))
          throw Error("\u673A\u5668\u8BB0\u5F55\u6574\u7406\u540E\u6B63\u6587\u4E0D\u4E00\u81F4\uFF0C\u672A\u4FDD\u5B58");
      }
      return joined;
    }
  };
}
function checkedEntryBody(raw, registry) {
  const split = workspaceBody(raw, registry);
  const { morphology: morphology2, identity } = split;
  for (const space of morphology2?.spaces ?? [])
    if (!workspaceOwner(registry, space))
      throw Error("\u5F62\u6001\u7A7A\u95F4\u7F3A\u5C11\u8BCD\u6027\u5F52\u5C5E\uFF0C\u8BF7\u5148\u79BB\u7EBF\u8FC1\u79FB");
  if (identity)
    verifyEntryReferences(raw, identity, morphology2 ?? { spaces: [] });
  return split;
}

// src/adapters/markdown/workspace-tags.ts
var import_yaml8 = __toESM(require_dist());
function workspaceTags(text2, propertiesOnly = false) {
  const tags = /* @__PURE__ */ new Set();
  let warning = "";
  const header = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)^(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/m;
  const match = header.exec(text2);
  if (match?.index === 0) {
    try {
      const doc = (0, import_yaml8.parseDocument)(match[1]);
      if (doc.errors.length) throw doc.errors[0];
      const value = doc.toJS({ maxAliasCount: 0 })?.tags;
      const items = Array.isArray(value) ? value : typeof value === "string" ? value.split(/[,，\s]+/) : [];
      for (const item of items)
        if (typeof item === "string" && item.trim())
          tags.add(item.trim().replace(/^#/, ""));
      if (propertiesOnly && doc.has("tags")) return { tags, warning };
    } catch {
      warning = "\u5C5E\u6027\u683C\u5F0F\u672A\u5B8C\u6210\uFF0C\u6682\u65F6\u53EA\u8BFB\u53D6\u6B63\u6587\u6807\u7B7E\u3002";
    }
    text2 = text2.slice(match[0].length);
  }
  let fence = "", comment = "";
  for (const line of text2.split(/\r?\n/)) {
    if (fence) {
      if (new RegExp(`^ {0,3}${fence[0]}{${fence.length},}\\s*$`).test(line))
        fence = "";
      continue;
    }
    const start2 = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (!comment && start2) {
      fence = start2[1];
      continue;
    }
    if (/^(?: {4}|\t)/.test(line) && !comment) continue;
    let visible = "";
    for (let i = 0; i < line.length; ) {
      if (comment) {
        const end2 = line.indexOf(comment, i);
        if (end2 < 0) break;
        i = end2 + comment.length;
        comment = "";
        visible += " ";
        continue;
      }
      if (line.startsWith("<!--", i)) {
        comment = "-->";
        i += 4;
        continue;
      }
      if (line.startsWith("%%", i)) {
        comment = "%%";
        i += 2;
        continue;
      }
      if (line.startsWith("[[", i)) {
        const end2 = line.indexOf("]]", i + 2);
        if (end2 >= 0) {
          i = end2 + 2;
          visible += " ";
          continue;
        }
      }
      if (line[i] === "`") {
        let j = i + 1;
        while (line[j] === "`") j++;
        const end2 = line.indexOf(line.slice(i, j), j);
        if (end2 >= 0) {
          i = end2 + (j - i);
          visible += " ";
          continue;
        }
        i = j;
        continue;
      }
      visible += line[i++];
    }
    for (const m of visible.matchAll(
      /(?:^|[\s(（，、])#([\p{L}\p{M}\p{N}_\/-]+)/gu
    ))
      tags.add(m[1]);
  }
  return { tags, warning };
}
function tagFields(text2, migrateRow = true) {
  const front = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)^(?:---|\.\.\.)[ \t]*\r?\n/m.exec(text2);
  const header = front?.index === 0 ? front : void 0;
  if (/^---[ \t]*\r?\n/.test(text2) && !header)
    throw Error("\u8BCD\u6761\u5C5E\u6027\u533A\u6CA1\u6709\u95ED\u5408");
  const doc = (0, import_yaml8.parseDocument)(header?.[1] ?? "");
  if (doc.errors.length || doc.warnings.length || doc.contents && !(0, import_yaml8.isMap)(doc.contents))
    throw Error("\u8BF7\u5148\u68C0\u67E5\u8BCD\u6761\u5C5E\u6027");
  const value = doc.toJS({ maxAliasCount: 0 })?.tags;
  const items = value == null ? [] : typeof value === "string" ? value.split(/[,，\s]+/) : value;
  if (!Array.isArray(items) || items.some((x) => typeof x !== "string"))
    throw Error("tags \u5E94\u4E3A\u6587\u672C\u6216\u6807\u7B7E\u5217\u8868");
  const tags = new Set(
    items.map((x) => x.trim().replace(/^#/, "")).filter(Boolean)
  );
  const body = text2.slice(header?.[0].length ?? 0);
  const row = /^(# [^\r\n]+\r?\n\r?\n)#(名词|动词|形容词|副词|冠词|代词|介词|连词|小品词|数词|感叹词|未分类)(?: #(阳性|阴性|中性|通性))?(?: (\[\[(第[一二三]变格法)\]\]))?[ \t]*(?:\r?\n){2}/m;
  const found = migrateRow ? row.exec(body) : null;
  const match = found && found.index === body.search(/^# /m) ? found : null;
  if (match) {
    for (const item of [match[2], match[3], match[5]]) if (item) tags.add(item);
  }
  function write(next) {
    const nl = text2.includes("\r\n") ? "\r\n" : "\n";
    if (!match && Array.isArray(value) && JSON.stringify(next) === JSON.stringify(value))
      return text2;
    if (!migrateRow && header) {
      const node = doc.get("tags", true);
      const start2 = text2.indexOf("\n") + 1;
      if (!doc.has("tags"))
        return text2.slice(0, start2) + `tags: ${JSON.stringify(next)}` + nl + text2.slice(start2);
      if ((0, import_yaml8.isNode)(node) && node.range) {
        const [from, to] = node.range;
        const tail = header[1].slice(from, to).match(/\r?\n$/)?.[0] ?? "";
        const gap = /\s/.test(text2[start2 + from - 1]) ? "" : " ";
        const candidate = text2.slice(0, start2 + from) + gap + JSON.stringify(next) + tail + text2.slice(start2 + to);
        if (JSON.stringify(tagFields(candidate, false).tags) !== JSON.stringify(next))
          throw Error("\u65E0\u6CD5\u5B89\u5168\u4FEE\u6539\u6807\u7B7E\uFF0C\u8BF7\u68C0\u67E5 tags \u5C5E\u6027");
        return candidate;
      }
    }
    doc.set("tags", next);
    const rest = !match ? body : body.replace(
      row,
      (_, title) => title + (match?.[4] ? match[4] + nl + nl : "")
    );
    return "---" + nl + doc.toString({ lineWidth: 0 }).replace(/\n/g, nl) + "---" + nl + rest;
  }
  return { tags: [...tags], write };
}

// src/domain/lexicon/properties.ts
function normalizeProperties(definitions, input) {
  const result = {};
  for (const id2 of Object.keys(input)) {
    if (!definitions.some((d) => d.feature === id2))
      throw new Error(`${id2}\uFF1A\u8BE5\u8BCD\u6027\u672A\u58F0\u660E\u6B64\u5C5E\u6027`);
  }
  for (const property2 of definitions) {
    const id2 = property2.feature;
    if (Object.hasOwn(input, id2)) result[id2] = matchOption(property2, input[id2]);
    else if (property2.required) throw new Error(`${id2}\uFF1A\u7F3A\u5C11\u5FC5\u586B\u5C5E\u6027`);
  }
  return Object.freeze(result);
}

// src/adapters/markdown/structured-entry.ts
function restoreLexeme(basename, raw, metadata, registry) {
  if (!hasEntryIdentity(raw)) return;
  const split = checkedEntryBody(raw, registry);
  const id2 = split.identity;
  if (!id2 || metadata.id !== void 0 || metadata.languagePack !== void 0)
    throw Error("\u8BCD\u6761\u8EAB\u4EFD\u91CD\u590D\u6216\u635F\u574F");
  const lemma = basename.trim().normalize("NFC");
  if (!lemma) throw Error("\u8BCD\u6761\u6587\u4EF6\u540D\u4E0D\u80FD\u4E3A\u7A7A");
  const { tags } = tagFields(raw, false);
  const { name, labels } = greekContext();
  const part = tags.map((t) => registry.partIds.find((id3) => name(id3) === t)).find(Boolean);
  if (!part) throw Error("\u8BF7\u5728 tags \u4E2D\u8865\u5145\u8BCD\u6027");
  const properties = {};
  for (const def of registry.part(part).properties) {
    const values = def.options.filter(
      (v) => tags.includes(featureLabel(labels, labels, def.feature, v))
    );
    if (values.length > 1) throw Error("\u8BCD\u6761\u542B\u51B2\u7A81\u7684\u5206\u7C7B\u6807\u7B7E");
    if (values.length) properties[def.feature] = values[0];
  }
  const block = split.morphology ?? { spaces: [] };
  const list2 = senses(raw).map(({ id: id3, zh, en }) => ({
    id: id3,
    text: zh,
    english: en
  }));
  if (new Set(list2.map((s) => s.id)).size !== list2.length)
    throw Error("\u4E49\u9879 ID \u91CD\u590D");
  return {
    id: id2,
    lemma,
    languagePack: registry.features.languageId,
    partOfSpeech: part,
    properties: normalizeProperties(
      registry.part(part).properties,
      properties
    ),
    senses: list2,
    morphology: block.spaces
  };
}

// src/languages/ancient-greek/form-index.ts
function loose(s) {
  return s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/ς/g, "\u03C3");
}
var Index = class {
  constructor(entries, issues = []) {
    this.entries = entries;
    this.issues = issues;
    for (const entry of entries)
      for (const id2 of new Set(entry.occurrences.map((o) => o.id))) {
        if (!this.byBlock.has(id2)) this.byBlock.set(id2, []);
        this.byBlock.get(id2).push(entry);
      }
    for (const e of entries)
      for (const [form, labels] of e.forms) {
        if (!this.exact.has(form)) this.exact.set(form, []);
        for (const [label, variants] of labels)
          this.exact.get(form).push({
            entry: e,
            label: e.structured?.labels.get(label) ?? label,
            ref: label,
            variants
          });
      }
    const groups = /* @__PURE__ */ new Map();
    for (const [key2, hits] of this.exact) {
      const bare = accentGroup(key2);
      if (!groups.has(bare)) groups.set(bare, []);
      groups.get(bare).push(...hits);
    }
    for (const [key2, hits] of this.exact) {
      const bare = accentGroup(key2);
      const marked = (h) => h.variants.some((v) => v.enclitic);
      const extras = groups.get(bare).filter(
        (h) => !hits.some((d) => d.entry === h.entry) && (marked(h) || hits.some(marked))
      );
      if (extras.length)
        this.contrasts.set(
          key2,
          extras.map((h) => ({ ...h, candidateOnly: true }))
        );
    }
  }
  entries;
  issues;
  exact = /* @__PURE__ */ new Map();
  // 词次按块预索引，避免每次移动或滚动编辑器都为每个词遍历整本词典。
  // 仅为后附词建立重音对立候选，不作为直接命中；不忽略气符，也不扩大到普通词。
  contrasts = /* @__PURE__ */ new Map();
  byBlock = /* @__PURE__ */ new Map();
  get(s) {
    return this.exact.get(formKey(s)) || [];
  }
  candidates(s) {
    const query = formKey(s), q2 = loose(query), hits = /* @__PURE__ */ new Map();
    for (const [f, items] of this.exact) {
      const a = loose(f);
      let n = 0;
      while (n < Math.min(q2.length, a.length) && q2[n] == a[n]) n++;
      const score = query === f ? 100 : a == q2 ? 90 : n >= 3 && Math.max(q2.length, a.length) - n <= 4 ? n : 0;
      if (score)
        for (const { entry } of items)
          hits.set(entry.name, Math.max(score, hits.get(entry.name) || 0));
    }
    return [...hits].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  }
  // 本次选择只属于「块编号 + 词序 + 原形」。人工消歧从不改变全局词典。
  picks(form, id2, ordinal) {
    return (this.byBlock.get(id2) || []).flatMap(
      (entry) => entry.occurrences.filter(
        (o) => o.id === id2 && o.ordinal === ordinal && formKey(o.form) === formKey(form)
      ).map((o) => ({ entry, label: o.label }))
    );
  }
  // 一处统一生成候选，交互、渲染、汇总不再各自复刻匹配规则。
  matches(word, id2 = "") {
    const { form, ordinal, next } = word;
    const direct = [
      ...this.get(form),
      ...this.contrasts.get(formKey(form)) || []
    ];
    if (!next) return direct;
    const base = hostForm(form);
    if (!base) return direct;
    const picks = this.picks(next, id2, ordinal + 1);
    if (picks.length > 1) return direct;
    const right = this.get(next).filter(
      (h) => !picks.length || picks[0].entry === h.entry && (!picks[0].label || picks[0].label === h.ref)
    );
    if (!picks.length && this.contrasts.has(formKey(next))) return direct;
    if (new Set(right.map((h) => h.entry)).size !== 1 || !right.every((h) => h.variants.every((v) => v.enclitic)))
      return direct;
    return [
      ...direct,
      ...(this.exact.get(base) || []).filter(
        (h) => !direct.some((d) => d.entry === h.entry && d.ref === h.ref)
      ).map((h) => ({ ...h, host: next }))
    ];
  }
  resolveWord(word, id2 = "") {
    const picks = this.picks(word.form, id2, word.ordinal);
    if (picks.length > 1) return;
    const matches = this.matches(word, id2);
    if (picks.length) {
      const { entry, label } = picks[0];
      if (!label && matches.some((h) => h.entry === entry))
        return { entry, label: "" };
      const chosen = matches.find((h) => h.entry === entry && h.ref === label);
      if (!chosen) return;
      return { entry, label: chosen.label };
    }
    if (!matches.some((h) => !h.candidateOnly) || new Set(matches.map((h) => h.entry)).size !== 1)
      return;
    return { entry: matches[0].entry, label: "" };
  }
  resolve(form, id2 = "", ordinal = 0) {
    return this.resolveWord({ form, ordinal }, id2);
  }
};

// src/application/reading-index.ts
function project(doc, lexeme) {
  const { name, labels } = greekContext();
  const index = new FormIndex([lexeme], greekRules);
  const property2 = (id2) => Object.hasOwn(lexeme.properties, id2) ? featureLabel(labels, labels, id2, lexeme.properties[id2]) : "";
  const structured = {
    lexeme,
    raw: doc.raw,
    facts: /* @__PURE__ */ new Map(),
    labels: /* @__PURE__ */ new Map(),
    origins: /* @__PURE__ */ new Map(),
    gender: property2("gender"),
    declension: property2("declension")
  };
  const entry = {
    structured,
    name: doc.name,
    occurrences: records(doc.raw),
    firstUnit: String(doc.meta.\u9996\u89C1\u5355\u5143 || doc.meta.\u9996\u89C1\u4F8B\u53E5 || ""),
    senseUnits: /* @__PURE__ */ new Map(),
    pos: name(lexeme.partOfSpeech),
    forms: /* @__PURE__ */ new Map(),
    formOrder: /* @__PURE__ */ new Map()
  };
  let order = 0;
  for (const space of lexeme.morphology) {
    const layout = space.template.layout;
    const axes = [
      ...layout.slices,
      ...layout.sections,
      layout.rows,
      ...layout.columns ? [layout.columns] : []
    ];
    const local = space.openValues;
    const ranks = axes.map((id2) => {
      const axis2 = space.template.axes.find((a) => a.id === id2);
      return new Map(
        [...axis2.values.map((v) => v.id), ...local[id2] ?? []].map((v, i) => [
          v,
          i
        ])
      );
    });
    const cells = [...space.cells].sort((a, b) => {
      for (const [i, axis2] of axes.entries()) {
        const delta = ranks[i].get(a.coordinate[axis2]) - ranks[i].get(b.coordinate[axis2]);
        if (delta) return delta;
      }
      return 0;
    });
    for (const { coordinate: coordinate2 } of cells) {
      const fact = index.get({
        lexemeId: lexeme.id,
        spaceId: space.id,
        coordinate: coordinate2
      });
      const ref = referenceKey(fact), pattern = formKey(fact.cell.pattern);
      structured.facts.set(ref, fact);
      const label = formatCoordinate(fact.template, fact.coordinate, labels);
      const open = fact.template.axes.length === 1 && fact.template.axes[0].mode === "open";
      const axis2 = fact.template.axes[0];
      const localValue = open && !axis2.values.some((v) => v.id === coordinate2[axis2.id]);
      structured.labels.set(
        ref,
        localValue ? fact.cell.note || featureLabel(labels, labels, axis2.id) : label
      );
      if (!entry.formOrder.has(pattern)) entry.formOrder.set(pattern, order++);
    }
  }
  const counts = /* @__PURE__ */ new Map();
  for (const label of structured.labels.values())
    counts.set(label, (counts.get(label) ?? 0) + 1);
  for (const [ref, label] of structured.labels)
    if (counts.get(label) > 1) {
      const fact = structured.facts.get(ref);
      structured.labels.set(
        ref,
        `${label}\uFF08${fact.spaceId} \xB7 ${Object.values(fact.coordinate).join("/")}\uFF09`
      );
    }
  for (const spelling of index.spellings()) {
    const slots = /* @__PURE__ */ new Map();
    for (const { fact, variants } of index.lookup(spelling)) {
      const ref = referenceKey(fact);
      slots.set(ref, [...variants]);
      if (spelling === formKey(lexeme.lemma))
        entry.formOrder.set(formKey(fact.cell.pattern), -1);
    }
    entry.forms.set(spelling, slots);
  }
  for (const { origin } of originRecords(doc.raw)) {
    const [kind, ref, unit] = origin;
    if (kind === "sense" && !entry.senseUnits.has(ref))
      entry.senseUnits.set(ref, unit);
    if (kind === "form" && !structured.origins.has(ref))
      structured.origins.set(ref, origin);
  }
  return entry;
}
function readingIndex(docs) {
  const entries = [], issues = [];
  const ids2 = /* @__PURE__ */ new Map();
  for (const doc of docs) {
    if (doc.error) {
      issues.push(`${doc.name}\uFF1A${doc.error}`);
      continue;
    }
    if (doc.meta.\u793A\u4F8B === true || /^#结构示例\s*$/m.test(doc.raw)) continue;
    try {
      const lexeme = restoreLexeme(
        doc.name,
        doc.raw,
        doc.meta,
        greekContext().registry
      );
      if (!lexeme) {
        throw Error("\u7F3A\u5C11\u7ED3\u6784\u5316\u8BCD\u6761\u8EAB\u4EFD\uFF0C\u8BF7\u5148\u79BB\u7EBF\u8FC1\u79FB\u65E7\u8BCD\u8868");
      }
      ids2.set(lexeme.id, (ids2.get(lexeme.id) ?? 0) + 1);
      entries.push(project(doc, lexeme));
    } catch (error) {
      issues.push(`${doc.name}\uFF1A${String(error)}`);
    }
  }
  return new Index(
    entries.filter((entry) => {
      if (ids2.get(entry.structured.lexeme.id) === 1) return true;
      issues.push(`${entry.name}\uFF1A\u91CD\u590D\u8BCD\u6761 ID`);
      return false;
    }),
    issues
  );
}

// src/adapters/obsidian/entry-snapshot.ts
var meta = (raw) => (0, import_obsidian.parseYaml)(raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/)?.[1] || "") || {};
function indexEntry(file, raw) {
  const index = readingIndex([{ name: file.basename, raw, meta: meta(raw) }]);
  const data = index.entries[0]?.structured;
  if (!data || index.issues.length)
    throw Error(
      index.issues.join("\uFF1B") || "\u5F53\u524D\u6587\u4EF6\u4E0D\u662F\u7ED3\u6784\u5316\u8BCD\u6761\uFF0C\u65E7\u683C\u5F0F\u53EA\u8BFB\uFF0C\u8BF7\u5148\u8FC1\u79FB"
    );
  return data;
}

// src/adapters/obsidian/linked-notes.ts
var import_view = require("@codemirror/view");
var import_obsidian3 = require("obsidian");

// note-targets.yaml
var note_targets_default = "# Mo\xFBsa \u53F3\u952E\u83DC\u5355\uFF0C\u6309\u5217\u8868\u987A\u5E8F\u663E\u793A\u3002folder \u4ECE\u5E93\u6839\u5F00\u59CB\uFF0Ctags \u4E0D\u52A0 #\u3002\n# \u4FDD\u5B58\u4E3A UTF-8\uFF0C\u91CD\u65B0\u542F\u7528\u63D2\u4EF6\u540E\u751F\u6548\u3002\u53EF\u81EA\u884C\u589E\u52A0\u6761\u76EE\u3002\n- label: \u8BCD\u5E72\n  folder: 03 Morphology/Stems\n  tags: [\u8BCD\u5E72]\n- label: \u8BCD\u6839\n  folder: 03 Morphology/Roots\n  tags: [\u8BCD\u6839]\n- label: \u7279\u5F81\n  folder: 03 Morphology/Features\n  tags: [\u7279\u5F81]\n- label: \u77E5\u8BC6\u70B9\n  folder: 04 Grammar\n  tags: [\u77E5\u8BC6\u70B9]\r\n- label: \u8BCD\u7F00\n  folder: 03 Morphology/Affixes\n  tags: [\u8BCD\u7F00, \u6784\u8BCD]\n- label: \u8BED\u97F3\u89C4\u5F8B\n  folder: 04 Grammar/Phonology\n  tags: [\u77E5\u8BC6\u70B9, \u8BED\u97F3\u5B66]\r\n";

// src/ui/components/box.ts
var import_obsidian2 = require("obsidian");
var Box = class extends import_obsidian2.Modal {
  busy = false;
  constructor(app, title) {
    super(app);
    this.setTitle(title);
    this.contentEl.addClass("lexis-box");
  }
  note(text2) {
    return this.contentEl.createEl("p", { text: text2 });
  }
  input(label, value = "", multi = false) {
    const l = this.contentEl.createEl("label", { text: label });
    const e = multi ? l.createEl("textarea") : l.createEl("input");
    e.value = value;
    return e;
  }
  select(label, items) {
    const s = this.contentEl.createEl("label", { text: label }).createEl("select");
    for (const text2 of items) s.createEl("option", { text: text2, value: text2 });
    return s;
  }
  button(label, fn, stay = false) {
    const b = this.contentEl.createEl("button", {
      text: label,
      cls: stay ? "" : "mod-cta"
    });
    b.onclick = async () => {
      if (this.busy) return;
      this.busy = true;
      try {
        await fn();
        if (!stay) this.close();
      } catch (e) {
        problem(e);
      } finally {
        this.busy = false;
      }
    };
    return b;
  }
};
function problem(e) {
  new import_obsidian2.Notice("Mo\xFBsa \xB7 " + (e instanceof Error ? e.message : String(e)), 8e3);
}

// src/adapters/markdown/linked-note.ts
var import_yaml10 = __toESM(require_dist());

// src/adapters/markdown/study-properties.ts
var import_yaml9 = __toESM(require_dist());
function localDay(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}
function addStudyProperties(raw, at, day2) {
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const header = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)^(?:---|\.\.\.)[ \t]*(?=\r?$)/m.exec(raw);
  const hasHeader = header?.index === 0;
  if (/^\uFEFF?---[ \t]*\r?\n/.test(raw) && !hasHeader)
    throw Error("\u8BCD\u6761\u5C5E\u6027\u533A\u6CA1\u6709\u95ED\u5408");
  const doc = (0, import_yaml9.parseDocument)(hasHeader ? header[1] : "");
  if (doc.errors.length || doc.warnings.length || doc.contents && (!(0, import_yaml9.isMap)(doc.contents) || doc.contents.flow))
    throw Error("\u8BF7\u4F7F\u7528\u9010\u884C\u4E66\u5199\u7684 YAML \u7B14\u8BB0\u5C5E\u6027");
  const additions = /* @__PURE__ */ new Map();
  if (at && !doc.get("\u9996\u89C1\u5355\u5143") && !doc.get("\u9996\u89C1\u4F8B\u53E5")) {
    const path = at.path.replace(/\.md$/i, "");
    const sentence = at.blockId && /^lx-[a-z0-9-]+$/.test(at.blockId) ? `[[${path}#^${at.blockId}]]` : at.sentence;
    additions.set("\u9996\u89C1\u5355\u5143", `[[${path}]]`);
    additions.set("\u9996\u89C1\u4F8B\u53E5", sentence);
  }
  if (day2 && !doc.get("\u5B66\u4E60\u65E5\u671F")) additions.set("\u5B66\u4E60\u65E5\u671F", day2);
  if (!additions.size) return raw;
  const lines = [...additions].map(
    ([key2, value]) => `${key2}: ${JSON.stringify(value)}`
  );
  if (!hasHeader) return `---${nl}${lines.join(nl)}${nl}---${nl}${nl}${raw}`;
  if ([...additions.keys()].some((key2) => doc.has(key2))) {
    for (const [key2, value] of additions) doc.set(key2, value);
    return `---${nl}${doc.toString({ lineWidth: 0 }).replace(/\n/g, nl)}---` + raw.slice(header[0].length);
  }
  const pos = raw.indexOf("\n") + 1;
  return raw.slice(0, pos) + lines.join(nl) + nl + raw.slice(pos);
}

// src/adapters/markdown/linked-note.ts
function validSegment(s) {
  return !!s && s === s.trim() && !/^[.]|[.]$|[\\/:*?"<>|#\[\]^\x00-\x1f]|^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(
    s
  );
}
function parseTargets(raw) {
  const rows2 = (0, import_yaml10.parse)(raw);
  if (!Array.isArray(rows2) || !rows2.length) throw Error("\u9700\u8981\u975E\u7A7A\u7684\u83DC\u5355\u5217\u8868");
  const labels = /* @__PURE__ */ new Set();
  return rows2.map((row, i) => {
    const { label, folder, tags } = row ?? {};
    if (typeof label !== "string" || !label.trim() || labels.has(label.trim()) || typeof folder !== "string" || !folder.split("/").every(validSegment) || !Array.isArray(tags) || !tags.length || tags.some(
      (t) => typeof t !== "string" || !/^[\p{L}\p{M}\p{N}_-]+(?:\/[\p{L}\p{M}\p{N}_-]+)*$/u.test(t)
    ))
      throw Error(`\u7B2C ${i + 1} \u9879\u7684\u83DC\u5355\u540D\u3001\u76EE\u5F55\u6216\u6807\u7B7E\u65E0\u6548\uFF0C\u8BF7\u68C0\u67E5\u662F\u5426\u91CD\u540D`);
    labels.add(label.trim());
    return { label: label.trim(), folder, tags };
  });
}
function linkedPath(target2, input) {
  const name = input.trim().replace(/\.md$/i, "");
  if (!validSegment(name))
    throw Error("\u8BF7\u8F93\u5165\u6709\u6548\u7684\u7B14\u8BB0\u540D\uFF0C\u4E0D\u542B\u76EE\u5F55\u6216\u53CC\u94FE\u7B26\u53F7");
  return `${target2.folder}/${name}.md`;
}
function linkedContent(target2) {
  return `---
${(0, import_yaml10.stringify)({ \u5B66\u4E60\u65E5\u671F: localDay(/* @__PURE__ */ new Date()), tags: target2.tags })}---
`;
}
function linkRange(raw, from, to, hit) {
  const selected = raw.slice(from, to);
  const name = selected.trim();
  if (name && !/[\r\n|\[\]]/.test(selected) && (hit == null || from <= hit && hit <= to)) {
    const start3 = from + selected.indexOf(name);
    return { start: start3, end: start3 + name.length, name };
  }
  const start2 = hit ?? to;
  return { start: start2, end: start2, name: "" };
}

// src/adapters/obsidian/linked-notes.ts
async function registerLinkedNotes(plugin) {
  const { app } = plugin, { vault } = app;
  const config = `${plugin.manifest?.dir}/note-targets.yaml`;
  let targets;
  try {
    const custom = plugin.manifest?.dir && await vault.adapter.exists(config);
    targets = parseTargets(
      custom ? await vault.adapter.read(config) : note_targets_default
    );
  } catch (e) {
    problem(`note-targets.yaml \u8BFB\u53D6\u5931\u8D25\uFF0C\u5DF2\u505C\u7528\u65B0\u5EFA\u5E76\u94FE\u63A5\u83DC\u5355\uFF1A${e}`);
    return;
  }
  const hits = /* @__PURE__ */ new WeakMap();
  plugin.registerEvent(
    app.workspace.on("editor-menu", (menu, editor, info) => {
      const source = info?.file;
      if (!source) return;
      const path = source.path, raw = editor.getValue();
      const range = linkRange(
        raw,
        editor.posToOffset(editor.getCursor("from")),
        editor.posToOffset(editor.getCursor("to")),
        hits.get(editor)
      );
      const unchanged = () => info.file === source && source.path === path && vault.getAbstractFileByPath(path) === source && (!info.editor || info.editor === editor) && editor.getValue() === raw;
      function open(target2) {
        const box = new Box(app, `\u65B0\u5EFA\u5E76\u94FE\u63A5 \xB7 ${target2.label}`);
        const input = box.input("\u7B14\u8BB0\u540D", range.name);
        box.note(
          `\u76EE\u5F55\uFF1A${target2.folder}\u3000\u6807\u7B7E\uFF1A${target2.tags.map((t) => "#" + t).join(" ")}`
        );
        const save = box.button("\u65B0\u5EFA\u5E76\u94FE\u63A5", async () => {
          const dest = linkedPath(target2, input.value);
          if (!unchanged()) throw Error("\u539F\u7B14\u8BB0\u5DF2\u6539\u53D8\uFF0C\u8BF7\u91CD\u65B0\u53F3\u952E\u9009\u62E9\u4F4D\u7F6E");
          let file = vault.getAbstractFileByPath(dest);
          if (file === source) throw Error("\u8BF7\u9009\u62E9\u5176\u4ED6\u7B14\u8BB0\u540D");
          if (!file) {
            const folder = vault.getAbstractFileByPath(target2.folder);
            if (!folder) await vault.createFolder(target2.folder);
            else if (!(folder instanceof import_obsidian3.TFolder))
              throw Error("\u76EE\u6807\u76EE\u5F55\u88AB\u540C\u540D\u6587\u4EF6\u5360\u7528");
            if (!unchanged()) throw Error("\u539F\u7B14\u8BB0\u5DF2\u6539\u53D8\uFF0C\u8BF7\u91CD\u65B0\u53F3\u952E\u9009\u62E9\u4F4D\u7F6E");
            file = await vault.create(dest, linkedContent(target2));
          }
          if (!(file instanceof import_obsidian3.TFile)) throw Error("\u76EE\u6807\u4E0D\u662F\u7B14\u8BB0");
          if (!unchanged())
            throw Error(`\u539F\u7B14\u8BB0\u5DF2\u6539\u53D8\uFF0C\u672A\u63D2\u5165\u94FE\u63A5\u3002\u76EE\u6807\u7B14\u8BB0\u5DF2\u4FDD\u7559\uFF1A${dest}`);
          const short = app.metadataCache.fileToLinktext(file, path, true);
          const resolved = app.metadataCache.getFirstLinkpathDest(short, path);
          const text2 = resolved && resolved !== file ? file.path.slice(0, -3) : short;
          const alias = range.name || file.basename;
          const link = text2 === alias ? `[[${text2}]]` : `[[${text2}|${alias}]]`;
          editor.replaceRange(
            link,
            editor.offsetToPos(range.start),
            editor.offsetToPos(range.end)
          );
          editor.setCursor(editor.offsetToPos(range.start + link.length));
          editor.focus();
        });
        const refresh = () => {
          let exists = false;
          try {
            exists = vault.getAbstractFileByPath(
              linkedPath(target2, input.value)
            ) instanceof import_obsidian3.TFile;
          } catch {
          }
          save.textContent = exists ? "\u94FE\u63A5\u5DF2\u6709\u7B14\u8BB0" : "\u65B0\u5EFA\u5E76\u94FE\u63A5";
        };
        refresh();
        input.oninput = refresh;
        input.onkeydown = (e) => {
          if (e.key === "Enter" && !e.isComposing) {
            e.preventDefault();
            save.click();
          }
        };
        box.open();
        input.focus();
        input.select();
      }
      const fill = (sub) => {
        for (const target2 of targets)
          sub.addItem(
            (i) => i.setTitle(target2.label).onClick(() => open(target2))
          );
      };
      menu.addItem((item) => {
        item.setTitle("\u65B0\u5EFA\u5E76\u94FE\u63A5\u7B14\u8BB0").setIcon("file-plus");
        const sub = item.setSubmenu?.();
        if (sub) fill(sub);
        else
          item.onClick((e) => {
            const popup = new import_obsidian3.Menu();
            fill(popup);
            if ("clientX" in e) popup.showAtMouseEvent(e);
            else
              popup.showAtPosition({
                x: window.innerWidth / 2,
                y: window.innerHeight / 2
              });
          });
      });
    })
  );
  return (event) => {
    if (!event.clientX && !event.clientY || !event.target) return;
    const view = import_view.EditorView.findFromDOM?.(event.target);
    const editor = view?.state.field(import_obsidian3.editorInfoField, false)?.editor;
    if (!view || !editor) return;
    const hit = view.posAtCoords({ x: event.clientX, y: event.clientY });
    if (hit == null) return;
    hits.set(editor, hit);
    setTimeout(() => hits.delete(editor), 0);
  };
}

// src/adapters/obsidian/note-callout.ts
function noteEdit(raw, start2, end2) {
  const before = raw.slice(0, start2), after = raw.slice(end2);
  const left = !before || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
  const right = !after || after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
  const content = raw.slice(start2, end2).split("\n").map((line) => "> " + line).join("\n");
  const block = left + "> [!note]\n" + content;
  return { text: block + right, cursor: start2 + block.length };
}
function insertNote(editor) {
  const from = editor.getCursor("from"), to = editor.getCursor("to");
  const { text: text2, cursor } = noteEdit(
    editor.getValue(),
    editor.posToOffset(from),
    editor.posToOffset(to)
  );
  editor.replaceRange(text2, from, to);
  editor.setCursor(editor.offsetToPos(cursor));
  editor.focus();
}
function registerNoteMenu(plugin) {
  plugin.registerEvent(
    plugin.app.workspace.on("editor-menu", (menu, editor) => {
      menu.addItem(
        (item) => item.setTitle("\u63D2\u5165\u4E00\u6761\u6CE8\u91CA").setIcon("sticky-note").onClick(() => insertNote(editor))
      );
    })
  );
}

// src/adapters/markdown/workspace-template.md
var workspace_template_default = "## \u91CA\u4E49\n\n{{sense}}\n\n## \u8BCD\u6E90\u4E0E\u6784\u8BCD\n\n## \u642D\u914D\n\n## \u4E2A\u4EBA\u7B14\u8BB0\n\n## \u5F62\u6001\n";

// src/adapters/markdown/sense-editor.ts
function insertSection(raw, block) {
  const at = raw.search(/^<!-- mousa:(?:word|first|id)\b/m);
  const p = at < 0 ? raw.length : at;
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  return raw.slice(0, p).trimEnd() + nl + nl + block + nl + nl + raw.slice(p);
}
function saveSense(raw, selected, zh, en) {
  zh = zh.trim();
  en = en.trim();
  if (!selected) throw Error("\u8BF7\u9009\u62E9\u4E49\u9879");
  const list2 = senses(raw), newSense = selected === "new";
  const old = newSense ? void 0 : list2.find((s) => s.id === selected);
  if (!newSense && !old) throw Error("\u4E49\u9879\u4F4D\u7F6E\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00");
  if (!zh && !en) {
    if (old?.zh || old?.en) throw Error("\u8BF7\u4FDD\u7559\u81F3\u5C11\u4E00\u6761\u91CA\u4E49");
    if (!old || newSense) throw Error("\u8BF7\u586B\u5199\u65B0\u4E49\u9879\u7684\u91CA\u4E49");
    return { raw, id: old.id };
  }
  if (old && old.zh === zh && old.en === en) return { raw, id: old.id };
  if (list2.some((s) => s !== old && s.zh === zh && s.en === en))
    throw Error("\u5DF2\u6709\u76F8\u540C\u91CA\u4E49\uFF0C\u8BF7\u76F4\u63A5\u9009\u62E9\u5BF9\u5E94\u4E49\u9879");
  const id2 = old?.id || nextSenseId(raw);
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const br = old ? /<br\s*\/?>[ \t]*\r?\n/i.exec(raw.slice(old.from, old.from + old.length))?.[0].trim() ?? "  " : "<br>";
  const block = `**${id2}**\u3000\u91CA\u4E49\uFF1A${zh}${br}${nl}\u82F1\u6587\u91CA\u4E49\uFF1A${en} ^sense-${id2}`;
  if (old)
    raw = raw.slice(0, old.from) + block + raw.slice(old.from + old.length);
  else if (list2.length) {
    const last = list2[list2.length - 1], at = last.from + last.length;
    raw = raw.slice(0, at) + nl + nl + block + raw.slice(at);
  } else if (/^## 释义[ \t]*$/m.test(raw))
    raw = raw.replace(/^## 释义[ \t]*$/m, (h) => h + nl + nl + block);
  else raw = insertSection(raw, "## \u91CA\u4E49" + nl + nl + block);
  return { raw, id: id2 };
}
function nextSenseId(raw) {
  let max = 0;
  for (const hit of raw.matchAll(/\^sense-(\d+)/g))
    max = Math.max(max, Number(hit[1]));
  if (!Number.isSafeInteger(max + 1)) throw Error("\u4E49\u9879\u7F16\u53F7\u8D85\u51FA\u8303\u56F4");
  return String(max + 1).padStart(2, "0");
}
function blankSense(id2, nl = "\n") {
  const prefix = `**${id2}**\u3000\u91CA\u4E49\uFF1A`;
  return {
    text: prefix + `<br>${nl}\u82F1\u6587\u91CA\u4E49\uFF1A ^sense-${id2}`,
    cursor: prefix.length
  };
}
function planBlankSense(raw) {
  const list2 = senses(raw);
  const heading2 = [...raw.matchAll(/^## 释义[ \t]*(?=\r?$)/gm)];
  if (heading2.length > 1) throw Error("\u5B58\u5728\u591A\u4E2A\u91CA\u4E49\u7AE0\u8282\uFF0C\u8BF7\u5148\u5408\u5E76");
  const id2 = nextSenseId(raw);
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const last = list2.at(-1);
  const tail = raw.search(/^<!-- mousa:(?:word|first|id)\b/m);
  const at = last ? last.from + last.length : heading2.length ? heading2[0].index + heading2[0][0].length : tail < 0 ? raw.length : tail;
  const prefix = (at ? nl + nl : "") + (heading2.length ? "" : "## \u91CA\u4E49" + nl + nl);
  const blank = blankSense(id2, nl);
  const insert = prefix + blank.text + (!heading2.length && tail >= 0 ? nl + nl : "");
  return { id: id2, at, insert, cursor: at + prefix.length + blank.cursor };
}

// src/adapters/markdown/workspace-template.ts
var import_yaml11 = __toESM(require_dist());
var templatePath = "90 Templates/\u8BCD\u6761\u6A21\u677F.md";
function expandTemplate(template, lemma, now = /* @__PURE__ */ new Date()) {
  const source = template.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  if (!/^#{1,6}[ \t]+\S/m.test(source))
    throw Error("\u6A21\u677F\u81F3\u5C11\u9700\u8981\u4E00\u4E2A Markdown \u6807\u9898");
  if (/<!--\s*(?:mousa|lexis|lex-index):|^\s*(?:`{3,}|~{3,})\s*mousa-morphology\b|\^sense-\d+/m.test(
    source
  ))
    throw Error("\u6A21\u677F\u4E0D\u80FD\u590D\u5236\u8BCD\u6761\u8EAB\u4EFD\u3001\u5386\u53F2\u8BB0\u5F55\u3001\u5F62\u6001\u5757\u6216\u4E49\u9879\u7F16\u53F7");
  const count = source.split("{{sense}}").length - 1;
  if (count > 1) throw Error("{{sense}} \u53EA\u80FD\u51FA\u73B0\u4E00\u6B21");
  const values = { lemma, date: localDay(now), sense: blankSense("01").text };
  let text2 = source.replace(
    /\{\{(lemma|date|sense)\}\}/g,
    (_, key2) => values[key2]
  );
  if (/^---[ \t]*\n/.test(text2)) {
    const header = /^---[ \t]*\n([\s\S]*?)^(?:---|\.\.\.)[ \t]*$/m.exec(text2);
    if (!header) throw Error("\u6A21\u677F\u7684 YAML \u5C5E\u6027\u6CA1\u6709\u95ED\u5408");
    const doc = (0, import_yaml11.parseDocument)(header[1]);
    if (doc.errors.length || doc.warnings.length)
      throw Error("\u8BF7\u68C0\u67E5\u6A21\u677F\u7684 YAML \u5C5E\u6027");
    const meta2 = doc.toJS({ maxAliasCount: 0 });
    if (meta2 != null && (typeof meta2 !== "object" || Array.isArray(meta2)))
      throw Error("\u8BF7\u7528\u952E\u503C\u5BF9\u586B\u5199\u6A21\u677F\u5C5E\u6027");
    if (meta2 && [
      "id",
      "languagePack",
      "partOfSpeech",
      "properties",
      "\u72B6\u6001",
      "\u8BCD\u5934\u72B6\u6001",
      "\u8BCD\u5178\u5F62\u786E\u8BA4\u72B6\u6001",
      "status"
    ].some((key2) => Object.hasOwn(meta2, key2)))
      throw Error("\u8BF7\u79FB\u9664\u6A21\u677F\u4E2D\u7684\u65E7\u7248\u7CFB\u7EDF\u5C5E\u6027\u6216\u786E\u8BA4\u72B6\u6001");
  }
  if ((text2.match(/^## 释义[ \t]*$/gm) ?? []).length > 1)
    throw Error("\u8BF7\u53EA\u4FDD\u7559\u4E00\u4E2A\u91CA\u4E49\u7AE0\u8282");
  if (!count) {
    const plan2 = planBlankSense(text2);
    text2 = text2.slice(0, plan2.at) + plan2.insert + text2.slice(plan2.at);
  }
  if (senses(text2)[0]?.id !== "01")
    throw Error("\u8BF7\u628A {{sense}} \u5355\u72EC\u653E\u5728 ## \u91CA\u4E49 \u4E0B\u65B9");
  return text2;
}

// src/adapters/markdown/move-references.ts
function moveReferences(raw, ref, next) {
  const picks = records(raw), origins = [...originRecords(raw)];
  if (picks.length !== (raw.match(/^<!-- mousa:word\b/gm) ?? []).length || origins.length !== (raw.match(/^<!-- mousa:first\b/gm) ?? []).length)
    throw Error("\u5B58\u5728\u635F\u574F\u7684\u5173\u8054\uFF0C\u8BF7\u5148\u6838\u5BF9\u8BB0\u5F55");
  if (next !== ref) {
    if (origins.some(
      ({ origin }) => origin[0] === "form" && origin[1] === next
    ) || picks.some((p) => p.label === next))
      throw Error("\u76EE\u6807\u683C\u4F4D\u5DF2\u6709\u5386\u53F2\u5F15\u7528\uFF0C\u4E0D\u80FD\u5408\u5E76");
    const changes = [];
    for (const p of picks)
      if (p.label === ref)
        changes.push({
          ...p,
          line: `<!-- mousa:word ${JSON.stringify([p.id, p.ordinal, p.form, next, ...p.sense ? [p.sense] : []]).replace(/-->/g, "--\\u003e")} -->`
        });
    for (const p of origins) {
      const [kind, key2, unit, id2, n] = p.origin;
      if (kind === "form" && key2 === ref)
        changes.push({ ...p, line: encodeOrigin([kind, next, unit, id2, n]) });
    }
    for (const c of changes.sort((a, b) => b.from - a.from))
      raw = raw.slice(0, c.from) + c.line + (raw.slice(c.from, c.to).match(/\r?\n$/)?.[0] ?? "") + raw.slice(c.to);
  }
  return raw;
}

// src/adapters/markdown/correct-cell.ts
function correctCell(raw, data, ref, to, note, pattern) {
  const fact = data.facts.get(ref);
  if (!fact) throw Error("\u8BF7\u9009\u62E9\u9700\u8981\u7EA0\u6B63\u7684\u5206\u6790");
  const next = referenceKey({ ...fact, coordinate: to });
  if (next !== ref && data.origins.has(next))
    throw Error("\u76EE\u6807\u683C\u4F4D\u5DF2\u6709\u5386\u53F2\u5F15\u7528\uFF0C\u4E0D\u80FD\u5408\u5E76");
  raw = moveReferences(raw, ref, next);
  return editMorphology(raw, raw, greekContext().registry, (d) => {
    const space = d.spaces.find((s) => s.id === fact.spaceId);
    if (!space) throw Error("\u539F\u7A7A\u95F4\u5DF2\u5931\u6548");
    space.correct(fact.coordinate, to, note, pattern);
    if (next !== ref && Object.values(d.views ?? {}).flat().some((r) => referenceKey({ ...r, lexemeId: fact.lexemeId }) === ref))
      throw Error("\u539F\u683C\u4F4D\u88AB\u5F62\u6001\u89C6\u56FE\u5F15\u7528\uFF0C\u8BF7\u5148\u6838\u5BF9\u89C6\u56FE");
  });
}

// src/domain/morphology/record-draft.ts
function isOpenList(space) {
  const { axes } = space.template;
  return axes.length === 1 && axes[0].mode === "open";
}
function recordDraft(spaces, draft, spellings) {
  const space = spaces.find((s) => s.id === draft.spaceId);
  if (!space) throw Error("\u627E\u4E0D\u5230\u76EE\u6807\u7A7A\u95F4");
  const pattern = draft.pattern.trim(), note = draft.note?.trim() || void 0;
  const incoming = spellings(pattern);
  if (!incoming.size) throw Error("\u8BF7\u8F93\u5165\u6709\u6548\u7684\u8BCD\u5F62");
  if (!isOpenList(space)) {
    if (!draft.coordinates.length) throw Error("\u8BF7\u81F3\u5C11\u9009\u62E9\u4E00\u4E2A\u7A7A\u683C\u4F4D");
    space.record(
      draft.coordinates.map((coordinate2) => ({ coordinate: coordinate2, pattern, note }))
    );
    return "recorded";
  }
  const known = new Set(
    space.cells.flatMap((cell3) => [...spellings(cell3.pattern)])
  );
  const overlap = [...incoming].filter((value2) => known.has(value2));
  if (overlap.length === incoming.size) return "covered";
  if (overlap.length) throw Error("\u90E8\u5206\u62FC\u5199\u5DF2\u7ECF\u6536\u5F55\uFF0C\u8BF7\u53EA\u586B\u5199\u65B0\u589E\u5F62\u5F0F");
  const axis2 = space.template.axes[0];
  const ids2 = /* @__PURE__ */ new Set([
    ...axis2.values.map((v) => v.id),
    ...space.openValues[axis2.id] ?? []
  ]);
  let index = 1;
  while (ids2.has(`v-${index}`)) index++;
  const value = `v-${index}`;
  space.addValue(axis2.id, value);
  space.record([{ coordinate: { [axis2.id]: value }, pattern, note }]);
  return "recorded";
}

// src/adapters/markdown/metadata-field.ts
var q = JSON.stringify;
function field(raw, key2, value) {
  const m = raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) throw Error("\u7B14\u8BB0\u7F3A\u5C11 YAML \u5C5E\u6027");
  const row = key2 + ": " + (value ? q(value) : ""), re = new RegExp("^" + key2 + ":.*$", "m");
  return (re.test(m[0]) ? m[0].replace(re, () => row) : m[0].replace(
    /\n---$/,
    () => raw.includes("\r\n") ? "\n" + row + "\r\n---" : "\n" + row + "\n---"
  )) + raw.slice(m[0].length);
}

// src/adapters/markdown/reading-binding.ts
function bindReading(data, word, block, source, choice) {
  const { entry, ref, sense, added = [] } = choice;
  if (entry.structured !== data || ref && !data.facts.has(ref) || added.some((r) => !data.facts.has(r)))
    throw Error("\u8BF7\u9009\u62E9\u6709\u6548\u7684\u683C\u4F4D");
  if (!data.lexeme.senses.some((s) => s.id === sense))
    throw Error("\u8BF7\u9009\u62E9\u6709\u6548\u7684\u4E49\u9879");
  return writeOccurrence(
    data.raw,
    word,
    block,
    source,
    { ref, sense, added },
    data.origins,
    entry.senseUnits
  );
}
function writeOccurrence(raw, word, block, source, choice, forms, meanings) {
  const { ref, sense, added } = choice;
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const existing = records(raw).filter(
    (r) => r.id === block && r.ordinal === word.ordinal
  );
  if (existing.length > 1) throw Error("\u672C\u8BCD\u6B21\u6709\u591A\u6761\u4EBA\u5DE5\u8BB0\u5F55\uFF0C\u8BF7\u5148\u6E05\u7406");
  const line = `<!-- mousa:word ${JSON.stringify([block, word.ordinal, word.form, ref, sense]).replace(/-->/g, "--\\u003e")} -->`;
  const old = existing[0];
  let result = old ? raw.slice(0, old.from) + line + nl + raw.slice(old.to) : raw + (raw.endsWith("\n") ? "" : nl) + line + nl;
  for (const id2 of /* @__PURE__ */ new Set([...added, ...ref ? [ref] : []]))
    if (!forms.has(id2))
      result += encodeOrigin(["form", id2, source, block, word.ordinal]) + nl;
  if (!meanings.has(sense))
    result += encodeOrigin(["sense", sense, source, block, word.ordinal]) + nl;
  return result;
}

// src/adapters/markdown/lesson-entry.ts
var import_yaml12 = __toESM(require_dist());
function ensureTaggedSpace(spaces, draft, tags, lemma) {
  if (!draft.spaceId.startsWith("pos:") || spaces.some((s) => s.id === draft.spaceId))
    return spaces;
  const { registry, name } = greekContext();
  const [, part, id2] = draft.spaceId.split(":");
  const space = workspaceSpace(registry, part, id2);
  if (space.id !== draft.spaceId || !tags?.includes(name(part)))
    throw Error("\u8BF7\u5148\u6DFB\u52A0\u5BF9\u5E94\u7684\u8BCD\u6027\u6807\u7B7E");
  const init = space.template.initialization;
  if (init)
    space.record([{ coordinate: { [init.axis]: init.value }, pattern: lemma }]);
  return [...spaces, space];
}
function checkedLemma(value) {
  const lemma = value.trim().normalize("NFC");
  if (!/^(?:\p{Script=Greek}\p{M}*)+['’ʼ᾽᾿]?$/u.test(lemma))
    throw Error("\u8BCD\u5178\u5F62\u5FC5\u987B\u662F\u5355\u4E2A\u5E0C\u814A\u8BED\u8BCD");
  return lemma;
}
function newEntryMarkdown(entry, draft) {
  const { registry } = greekContext();
  const lemma = checkedLemma(entry.lemma);
  const morphology2 = ensureTaggedSpace([], draft, entry.tags, lemma);
  if (!morphology2.length) throw Error("\u65B0\u8BCD\u6761\u5FC5\u987B\u4F7F\u7528\u6807\u7B7E\u5BF9\u5E94\u7684\u5F62\u6001\u7A7A\u95F4");
  const result = recordDraft(morphology2, draft, greekSpellings);
  if (result === "covered" && draft.note?.trim()) {
    const space = morphology2.find((s) => s.id === draft.spaceId);
    const at = space.cells[0].coordinate;
    space.correct(at, at, draft.note);
  }
  let raw = expandTemplate(entry.template ?? workspace_template_default, lemma).trimEnd();
  if (!/^## 形态[ \t]*$/m.test(raw)) raw += "\n\n## \u5F62\u6001";
  raw = applySenses(raw, entry.sense).raw;
  raw += `

${createMorphologyBlock({ spaces: morphology2 }, registry)}

<!-- mousa:id ${crypto.randomUUID()} -->
`;
  return tagFields(
    addStudyProperties(raw, void 0, localDay(/* @__PURE__ */ new Date())),
    false
  ).write(entry.tags);
}
function applySenses(raw, sense) {
  if (!sense.edits) return saveSense(raw, sense.id, sense.zh, sense.en);
  for (const edit of sense.edits) {
    const next = saveSense(raw, edit.fresh ? "new" : edit.id, edit.zh, edit.en);
    if (next.id !== edit.id) throw Error("\u4E49\u9879\u7F16\u53F7\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00");
    raw = next.raw;
  }
  return { raw, id: sense.id };
}
function lessonEntry(action, word, block, source, context2) {
  let raw, name, sense = "01";
  if (action.kind === "create") {
    name = checkedLemma(action.entry.lemma);
    raw = newEntryMarkdown(action.entry, action.draft);
    sense = action.entry.sense.id;
    for (const [k, v] of Object.entries({
      \u5B66\u4E60\u65E5\u671F: action.day,
      \u9996\u89C1\u5355\u5143: `[[${source}]]`,
      \u9996\u89C1\u4F8B\u53E5: `[[${source}#^${block}]]`
    }))
      raw = field(raw, k, v);
  } else {
    const data2 = action.data;
    name = action.name;
    if (!context2.some((d) => d.name === name && d.raw === data2.raw))
      throw Error("\u8BCD\u6761\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
    const edited = editEntryMarkdown(data2, action);
    raw = edited.raw;
    sense = edited.sense;
    name = edited.lemma;
  }
  const meta2 = (0, import_yaml12.parse)(
    raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? ""
  );
  const others = context2.filter(
    (d) => action.kind !== "existing" || d.name !== action.name
  );
  if (others.some((d) => d.name.normalize("NFC") === name))
    throw Error("\u5DF2\u6709\u540C\u540D\u8BCD\u6761\uFF0C\u8BF7\u9009\u62E9\u5173\u8054");
  const idx = readingIndex([...others, { name, raw, meta: meta2 }]);
  if (idx.issues.length) throw Error(idx.issues.join("\uFF1B"));
  const entry = idx.entries.find((e) => e.name === name), data = entry?.structured;
  if (!entry || !data) throw Error("\u7ED3\u6784\u5316\u8BCD\u6761\u65E0\u6CD5\u6062\u590D");
  const matching = idx.matches(word, block).filter((h) => h.entry === entry && h.ref);
  const refs = [...new Set(matching.map((h) => h.ref))];
  const added = action.kind === "existing" ? refs.filter((r) => !action.data.facts.has(r)) : refs;
  if (!refs.length || action.draft && !added.length)
    throw Error("\u586B\u5165\u8BCD\u5F62\u4E0D\u80FD\u5339\u914D\u5F53\u524D\u539F\u8BCD\uFF0C\u8BF7\u68C0\u67E5\u62FC\u5199\u4E0E\u683C\u4F4D");
  const ref = action.draft ? added.length === 1 ? added[0] : "" : action.kind === "existing" ? action.sense.ref : "";
  if (ref && !refs.includes(ref)) throw Error("\u683C\u4F4D\u5DF2\u7ECF\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
  raw = bindReading(data, word, block, source, {
    entry,
    ref,
    sense,
    added: action.draft ? added : []
  });
  return { name, raw };
}
function editEntryMarkdown(data, action) {
  const s = action.sense;
  const edited = applySenses(data.raw, s);
  let raw = edited.raw;
  const draft = action.draft;
  const old = data.lexeme, lemma = action.lemma === void 0 ? old.lemma : checkedLemma(action.lemma);
  if (action.moveFrom) {
    const original = data.facts.get(action.moveFrom);
    if (!original || !draft || draft.spaceId !== original.spaceId || draft.coordinates.length !== 1)
      throw Error("\u6539\u683C\u65F6\u8BF7\u9009\u62E9\u4E00\u4E2A\u7A7A\u683C");
    raw = correctCell(
      raw,
      data,
      action.moveFrom,
      draft.coordinates[0],
      draft.note ?? "",
      draft.pattern
    );
  } else if (action.note !== void 0 || action.pattern !== void 0) {
    const fact = data.facts.get(s.ref);
    if (!fact || draft) throw Error("\u8BF7\u5148\u9009\u62E9\u672C\u6B21\u5206\u6790\uFF0C\u518D\u4FEE\u6539\u5BF9\u5E94\u7684\u8BCD\u5F62");
    raw = correctCell(
      raw,
      data,
      s.ref,
      fact.coordinate,
      action.note,
      action.pattern
    );
  } else if (draft && !locateMorphology(raw)) {
    const spaces = ensureTaggedSpace([], draft, action.tags, lemma);
    recordDraft(spaces, draft, greekSpellings);
    raw = raw.trimEnd() + "\n\n" + createMorphologyBlock({ spaces }, greekContext().registry) + "\n";
  } else if (draft)
    raw = editMorphology(raw, raw, greekContext().registry, (d) => {
      const previous = d.spaces;
      const spaces = ensureTaggedSpace(previous, draft, action.tags, lemma);
      Object.assign(d, { spaces });
      if (recordDraft(spaces, draft, greekSpellings) === "covered") {
        if (spaces === previous) throw Error("\u5DF2\u6709\u8BCD\u5F62\uFF0C\u8BF7\u76F4\u63A5\u7ED1\u5B9A");
        const added = spaces.at(-1);
        const at = added.cells[0].coordinate;
        if (draft.note) added.correct(at, at, draft.note);
      }
    });
  if (action.tags) raw = tagFields(raw, false).write(action.tags);
  return { raw, sense: edited.id, lemma };
}

// src/ui/reading/binding-fields.ts
function bindingFields(panel, data, hits, prior) {
  const field2 = (title) => panel.createEl("label", { text: title });
  const form = hits.length ? field2("\u672C\u6B21\u5206\u6790").createEl("select") : void 0;
  if (form) {
    if (hits.length > 1)
      form.createEl("option", {
        text: "\u4EC5\u7ED1\u5B9A\u8BCD\u6761\u548C\u4E49\u9879\uFF0C\u6682\u4E0D\u6D88\u6B67",
        value: ""
      });
    for (const h of hits)
      form.createEl("option", { text: h.label, value: h.ref });
    if (prior?.label) form.value = prior.label;
    form.parentElement.hidden = hits.length === 1;
  }
  const sense = field2("\u672C\u6B21\u4E49\u9879").createEl("select");
  const drafts = /* @__PURE__ */ new Map();
  const originals = data?.lexeme.senses ?? [
    { id: "01", text: "", english: "" }
  ];
  for (const s of originals) {
    sense.createEl("option", {
      text: `${s.id} ${s.text || s.english || "\uFF08\u5C1A\u672A\u586B\u5199\u91CA\u4E49\uFF09"}`,
      value: s.id
    });
    drafts.set(s.id, { zh: s.text, en: s.english ?? "" });
  }
  const zh = field2("\u91CA\u4E49").createEl("input"), en = field2("\u82F1\u6587\u91CA\u4E49").createEl("input");
  sense.value = prior?.sense || "01";
  let current = "";
  const load2 = () => {
    if (current) {
      drafts.set(current, { zh: zh.value, en: en.value });
      const item = Array.from(sense.options).find((o) => o.value === current);
      if (item)
        item.textContent = `${current} ${zh.value || en.value || "\uFF08\u5C1A\u672A\u586B\u5199\u91CA\u4E49\uFF09"}`;
    }
    current = sense.value;
    const draft = drafts.get(current);
    zh.value = draft?.zh ?? "";
    en.value = draft?.en ?? "";
  };
  let next = Number(data ? nextSenseId(data.raw) : "02");
  const add = panel.createEl("button", { text: "\u65B0\u589E\u4E49\u9879" });
  add.type = "button";
  add.addClass("mousa-add-sense");
  sense.parentElement.after(add);
  if (form && hits.length > 1) form.parentElement.addClass("mousa-wide");
  add.onclick = () => {
    if (!zh.value.trim() && !en.value.trim()) {
      zh.focus();
      return;
    }
    const id2 = String(next++).padStart(2, "0");
    sense.createEl("option", { value: id2, text: `${id2} \uFF08\u65B0\u589E\u4E49\u9879\uFF09` });
    sense.value = id2;
    load2();
    zh.focus();
  };
  sense.onchange = load2;
  load2();
  const read = () => {
    if (form && form.selectedIndex < 0 || !sense.value)
      throw Error("\u539F\u6709\u5173\u8054\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
    load2();
    const edits = [...drafts].flatMap(([id2, values]) => {
      const old = originals.find((s) => s.id === id2);
      if (old && old.text === values.zh && (old.english ?? "") === values.en)
        return [];
      if (!old && id2 !== sense.value && !values.zh.trim() && !values.en.trim() && id2 === Array.from(drafts.keys()).at(-1))
        return [];
      return [{ id: id2, ...values, fresh: !old }];
    });
    return {
      edits,
      id: sense.value,
      zh: zh.value,
      en: en.value,
      ref: form?.value ?? ""
    };
  };
  return { read, form };
}

// src/ui/lexicon/tag-input.ts
function tagInput(tagBox, initial, message, changed) {
  const chips = tagBox.createEl("span");
  chips.className = "mousa-tags";
  const input = chips.createEl("input", {
    type: "text",
    placeholder: "\u8F93\u5165\u6807\u7B7E\uFF0C\u6309 Enter \u786E\u8BA4"
  });
  input.setAttribute("aria-label", "\u6807\u7B7E");
  input.autocomplete = "off";
  if (tagBox.tagName === "LABEL") {
    input.id = `mousa-tag-${crypto.randomUUID()}`;
    tagBox.setAttribute("for", input.id);
  }
  let tags = [...initial];
  const draw = () => {
    chips.replaceChildren();
    for (const tag of tags) {
      const chip = chips.createEl("button", {
        text: tag + " \xD7"
      });
      chip.type = "button";
      chip.setAttribute("aria-label", `\u79FB\u9664\u6807\u7B7E ${tag}`);
      chip.onclick = () => change(tags.filter((t) => t !== tag));
    }
    chips.append(input);
  };
  const change = (next) => {
    tags = next;
    draw();
    input.focus();
    changed(tags);
  };
  const commit = () => {
    const tag = input.value.trim().replace(/^#/, "").normalize("NFC");
    if (!input.value.trim()) return;
    if (!/^[\p{L}\p{M}\p{N}_-]+(?:\/[\p{L}\p{M}\p{N}_-]+)*$/u.test(tag) || /^\p{N}+$/u.test(tag)) {
      input.focus();
      throw Error("\u6BCF\u6B21\u8F93\u5165\u4E00\u4E2A\u6807\u7B7E\uFF0C\u4E0D\u4F7F\u7528\u7A7A\u683C\u6216\u7EAF\u6570\u5B57\u3002");
    }
    if (!tags.some((t) => t.normalize("NFC").toLowerCase() === tag.toLowerCase()))
      change([...tags, tag]);
    input.value = "";
    message.textContent = "";
  };
  input.onkeydown = (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      try {
        commit();
      } catch (error) {
        message.textContent = String(error);
      }
    } else if (e.key === "Backspace" && !input.value && tags.length) {
      e.preventDefault();
      if (!e.repeat) change(tags.slice(0, -1));
    }
  };
  chips.onclick = (e) => {
    if (e.target === chips) input.focus();
  };
  draw();
  return { commit, values: () => [...tags] };
}

// src/domain/morphology/projection.ts
function* projectSpace(space, focus) {
  const { layout, axes } = space.template;
  const local = space.openValues;
  const values = (id2) => [
    ...axes.find((a) => a.id === id2).values.map((v) => v.id),
    ...local[id2] ?? []
  ];
  const fixed = [...layout.slices, ...layout.sections];
  const groups = /* @__PURE__ */ new Map();
  if (focus) {
    if (Object.keys(focus).length !== fixed.length || !space.template.allows(focus) || fixed.some((axis2) => !values(axis2).includes(focus[axis2])))
      throw Error("\u5207\u7247\u5750\u6807\u4E0D\u5B8C\u6574\u6216\u8D85\u51FA\u6A21\u677F\u8303\u56F4");
    yield {
      at: focus,
      rows: values(layout.rows),
      columns: layout.columns ? values(layout.columns) : []
    };
    return;
  }
  if (!fixed.length) groups.set("[]", {});
  for (const { coordinate: coordinate2 } of space.cells) {
    const group = fixed.map((id2) => coordinate2[id2]);
    groups.set(
      JSON.stringify(group),
      Object.fromEntries(fixed.map((id2) => [id2, coordinate2[id2]]))
    );
  }
  const orders = fixed.map(
    (id2) => new Map(values(id2).map((value, index) => [value, index]))
  );
  const slices = [...groups.values()].sort((a, b) => {
    for (const [i, id2] of fixed.entries()) {
      const delta = orders[i].get(a[id2]) - orders[i].get(b[id2]);
      if (delta) return delta;
    }
    return 0;
  });
  const rows2 = values(layout.rows), columns = layout.columns ? values(layout.columns) : [];
  for (const at of slices) yield { at, rows: rows2, columns };
}

// src/ui/morphology/table-renderer.ts
function showSelection(button, pattern) {
  const text2 = pattern.trim();
  button.textContent = text2 || "\u2713";
  button.style.fontWeight = text2 ? "bold" : "";
}
function previewSelection(grid, pattern) {
  for (const button of grid.querySelectorAll(
    'button[aria-pressed="true"]:not([data-saved])'
  ))
    showSelection(button, pattern);
}
function renderMorphology(el, data, labels, interaction, viewsOnly = false, bindCell) {
  const label = (id2, value) => featureLabel(labels, labels, id2, value);
  const doc = el.ownerDocument;
  const fragment = doc.createDocumentFragment();
  function add(parent, tag, text2 = "") {
    const child = doc.createElement(tag);
    child.textContent = text2;
    parent.appendChild(child);
    return child;
  }
  function grid(title, headers) {
    const table2 = add(fragment, "table");
    table2.dataset.mousaProjection = "true";
    if (title) add(table2, "caption", title);
    const tr = add(add(table2, "thead"), "tr");
    for (const header of headers) add(tr, "th", header).scope = "col";
    return add(table2, "tbody");
  }
  const spaces = new Map(data.spaces.map((s) => [s.id, s]));
  for (const [title, refs] of Object.entries(data.views ?? {})) {
    const body = grid(title, ["\u5F62\u6001", "\u8BCD\u5F62"]);
    for (const ref of refs) {
      const space = spaces.get(ref.spaceId);
      const row = add(body, "tr");
      add(
        row,
        "th",
        formatCoordinate(space.template, ref.coordinate, labels)
      ).scope = "row";
      const td = add(row, "td", space.get(ref.coordinate)?.pattern ?? "");
      bindCell?.(td, ref);
    }
  }
  if (viewsOnly) {
    el.replaceChildren(fragment);
    return;
  }
  for (const space of data.spaces) {
    let drawCell2 = function(tr, coordinate2) {
      if (!space.template.allows(coordinate2)) return unavailableCell(tr);
      const cell3 = space.get(coordinate2);
      const td = add(tr, "td", cell3?.pattern ?? "");
      if (cell3?.note) td.title = cell3.note;
      if (!interaction && (!open || cell3))
        bindCell?.(td, { spaceId: space.id, coordinate: coordinate2 });
      const saved = cell3 && interaction?.saved?.(coordinate2);
      if (saved) {
        td.textContent = "";
        const button = add(td, "button", saved.removed ? "\uFF0B" : cell3.pattern);
        button.type = "button";
        button.setAttribute(
          "aria-label",
          formatCoordinate(space.template, coordinate2, labels)
        );
        button.setAttribute("aria-pressed", String(saved.active));
        button.dataset.saved = "true";
        button.classList.toggle("mod-cta", saved.active);
        button.onclick = saved.choose;
      }
      if (interaction && !cell3) {
        const button = add(td, "button");
        button.type = "button";
        button.setAttribute(
          "aria-label",
          formatCoordinate(space.template, coordinate2, labels)
        );
        const update = () => {
          const pressed = interaction.selected(coordinate2);
          button.setAttribute("aria-pressed", String(pressed));
          button.classList.toggle("mod-cta", pressed);
          if (pressed) showSelection(button, interaction.draftPattern());
          else {
            button.textContent = "\uFF0B";
            button.style.fontWeight = "";
          }
        };
        button.onclick = () => {
          interaction.toggle(coordinate2);
          update();
        };
        update();
      }
      return td;
    };
    var drawCell = drawCell2;
    const { layout } = space.template;
    const open = isOpenList(space);
    const optional = (id2) => space.template.axes.find((a) => a.id === id2)?.optionalValue;
    const optionalColumn = optional(layout.columns), optionalRow = optional(layout.rows);
    let rendered = false;
    for (const { at, rows: rows2, columns } of projectSpace(
      space,
      interaction?.focus
    )) {
      const caption = Object.entries(at).map(([axis2, id2]) => label(axis2, id2));
      if (data.spaces.length > 1) caption.unshift(space.id);
      const headers = layout.columns ? columns.map((v) => label(layout.columns, v)) : ["\u8BCD\u5F62", "\u5206\u6790"];
      const body = grid(
        caption.join(" \xB7 "),
        open ? headers : [label(layout.rows), ...headers]
      );
      if (optionalColumn) {
        const dual = columns.indexOf(optionalColumn);
        if (dual >= 0)
          body.parentElement.querySelectorAll("th")[dual + 1].classList.add("mousa-dual-cell");
      }
      rendered = true;
      for (const id2 of rows2) {
        if (!space.template.allows({ ...at, [layout.rows]: id2 })) continue;
        const tr = add(body, "tr");
        if (!open) add(tr, "th", label(layout.rows, id2)).scope = "row";
        if (id2 === optionalRow) tr.classList.add("mousa-dual-cell");
        const base = { ...at, [layout.rows]: id2 };
        if (layout.columns) {
          for (const col of columns) {
            const td = drawCell2(tr, { ...base, [layout.columns]: col });
            if (col === optionalColumn) td.classList.add("mousa-dual-cell");
          }
        } else {
          const cell3 = space.get(base);
          const td = drawCell2(tr, base);
          if (space.template.initialization?.value === id2)
            td.dataset.prototype = "true";
          const fallback = space.template.initialization?.value === id2 ? label(layout.rows, id2) : "";
          const analysis = add(tr, "td", cell3?.note || fallback);
          if (!interaction && open && cell3 && bindCell) {
            analysis.dataset.fallback = fallback;
            analysis.dataset.value = cell3.note ?? "";
            bindCell(analysis, {
              spaceId: space.id,
              coordinate: base,
              field: "note"
            });
          }
        }
      }
    }
    if (!rendered) add(fragment, "p", `${space.id} \xB7 \u6682\u65E0\u5DF2\u5F55\u5165\u7684\u5207\u7247`);
  }
  el.replaceChildren(fragment);
}
function unavailableCell(tr) {
  const td = tr.insertCell();
  td.textContent = "\u2014";
  td.title = "\u6B64\u7EC4\u5408\u4E0D\u9002\u7528";
  td.setAttribute("aria-disabled", "true");
  return td;
}

// src/ui/morphology/table-editor.ts
function openMorphologyEditor(app, context2, mode) {
  const box = new Box(app, mode.kind === "create" ? "\u65B0\u5EFA\u8BCD\u6761" : "\u8BCD\u6761\u5DE5\u4F5C\u53F0");
  mountMorphologyEditor(box, context2, mode);
  box.open();
}
function mountMorphologyEditor(box, context2, mode, initial = "") {
  const { registry, labels, name } = context2;
  const label = (id2, value) => featureLabel(labels, labels, id2, value);
  const root = box.contentEl;
  root.addClass("mousa-word-card");
  root.addClass("mousa-structured-card");
  const edit = mode.kind === "edit" ? mode : void 0;
  const existing = edit?.data.lexeme;
  const lemma = box.input("\u8BCD\u5178\u5F62", existing?.lemma ?? initial);
  const tags = edit ? tagFields(edit.data.raw, false).tags : [];
  const partsOf = (items) => items.map((t) => registry.partIds.find((id2) => name(id2) === t)).filter((id2) => !!id2);
  const tagBox = root.createEl("label", { text: "\u6807\u7B7E" });
  const error = root.createEl("small");
  error.addClass("mousa-tag-error");
  const tagControl = tagInput(tagBox, tags, error, () => reset());
  const binding = bindingFields(
    root,
    edit?.data,
    edit?.hits ?? [],
    edit?.prior
  );
  const current = () => edit?.data.facts.get(binding.form?.value ?? "");
  const pattern = box.input("\u586B\u5165\u8BCD\u5F62", current()?.cell.pattern ?? initial);
  let removed = "";
  const analysis = box.input("\u5206\u6790", "", true);
  analysis.addClass("mousa-analysis");
  const feedback = edit ? box.note("") : void 0;
  feedback?.addClass("mousa-route");
  feedback?.setAttribute("aria-live", "polite");
  pattern.parentElement.addClass("mousa-wide");
  if (!existing) pattern.placeholder = "\u7559\u7A7A\u65F6\u4F7F\u7528\u8BCD\u5178\u5F62";
  const section = root.createEl("details");
  section.addClass("mousa-grid");
  section.open = true;
  section.createEl("summary", { text: "\u8BCD\u5F62\u53D8\u5316" });
  const layoutBox = section.createEl("div");
  layoutBox.addClass("mousa-space-layout");
  const sidebar = layoutBox.createEl("div");
  sidebar.addClass("mousa-part-tabs");
  const page2 = layoutBox.createEl("div");
  page2.addClass("mousa-space-page");
  const filters = page2.createEl("div");
  filters.addClass("mousa-form-tabs");
  const spacesControl = filters.createEl("div");
  spacesControl.addClass("mousa-form-picker");
  const axesBar = filters.createEl("div");
  axesBar.addClass("mousa-axes");
  const grid = page2.createEl("div");
  grid.style.overflowX = "auto";
  pattern.oninput = () => {
    previewSelection(grid, pattern.value);
    describe();
  };
  const selected = /* @__PURE__ */ new Map();
  let activePart = "";
  let formValue = "";
  let parts = [];
  let visible = false;
  let space;
  let partId = "";
  function dropdown(parent, title, ids2, display) {
    const select = parent.createEl("label", { text: title }).createEl("select");
    for (const id2 of ids2)
      select.createEl("option", { text: display(id2), value: id2 });
    return select;
  }
  function isPrototype() {
    if (!space.template.initialization) return false;
    const text2 = pattern.value.trim();
    if (!text2) return true;
    try {
      const base = context2.spellings(lemma.value);
      return [...context2.spellings(text2)].every((key2) => base.has(key2));
    } catch {
      return false;
    }
  }
  function describe() {
    if (!visible) return;
    const open = isOpenList(space);
    const hit = current();
    if (feedback && edit) {
      feedback.textContent = "";
      if (removed) {
        const count = edit.hits[0].entry.occurrences.filter(
          (o) => o.label === removed
        ).length;
        const before = edit.data.labels.get(removed);
        const after = selected.size === 1 ? formatCoordinate(
          space.template,
          [...selected.values()][0],
          labels
        ) : "";
        feedback.textContent = after ? `${before} \u2192 ${after}\u3002\u9996\u89C1\u548C ${count} \u6761\u5DF2\u6307\u5B9A\u7684\u8BCD\u6B21\u4F1A\u4E00\u8D77\u66F4\u65B0\u3002` : "\u8BF7\u9009\u62E9\u4E00\u4E2A\u7A7A\u683C\u66FF\u6362\u539F\u683C\uFF0C\u6216\u518D\u70B9\u539F\u683C\u6062\u590D\u3002";
      } else if (selected.size && edit.hits.length)
        feedback.textContent = "\u4FDD\u7559\u539F\u683C\uFF0C\u65B0\u589E\u540C\u5F62\u683C\u4F4D\u3002";
      else if (hit && !open)
        feedback.textContent = "\u70B9\u7A7A\u683C\u8865\u5145\u540C\u5F62\uFF1B\u6539\u683C\u65F6\u5148\u53D6\u6D88\u539F\u683C\uFF0C\u518D\u9009\u65B0\u683C\u3002";
      else if (!hit && edit.hits.length)
        feedback.textContent = "\u70B9\u5DF2\u586B\u7684\u8BCD\u5F62\uFF0C\u9009\u62E9\u672C\u53E5\u7684\u5206\u6790\u3002";
      feedback.hidden = !feedback.textContent;
    }
    const prototype = open && isPrototype();
    const automatic = prototype ? label(
      space.template.initialization.axis,
      space.template.initialization.value
    ) : [...selected.values()].map((at) => formatCoordinate(space.template, at, labels)).join("\uFF1B");
    analysis.placeholder = automatic || (open ? "\u53EF\u586B\u5199\u8FD9\u4E2A\u8BCD\u5F62\u7684\u4F7F\u7528\u6761\u4EF6" : hit && !removed && edit?.data.labels.get(binding.form.value) || "\u70B9\u51FB \uFF0B \u9009\u62E9\u683C\u4F4D\uFF0C\u53EF\u591A\u9009");
  }
  function showSpace(target2) {
    const same2 = space?.id === target2.id;
    space = target2;
    if (!same2) {
      analysis.value = current()?.cell.note ?? "";
      selected.clear();
      removed = "";
    }
    const hit = current() ?? edit?.data.facts.get(edit.hits[0]?.ref ?? "");
    axesBar.replaceChildren();
    const { layout, axes, analysisOrder } = space.template;
    const key2 = (at) => JSON.stringify(analysisOrder.map((id2) => at[id2]));
    const fixed = [...layout.slices, ...layout.sections].filter(
      (axis2) => axis2 !== layout.formAxis
    );
    const selectors = fixed.map((axis2) => {
      const values = axes.find((a) => a.id === axis2).values.map((v) => v.id);
      const field2 = dropdown(
        axesBar,
        label(axis2),
        [...values, ...space.openValues[axis2] ?? []],
        (v) => label(axis2, v)
      );
      if (hit?.spaceId === space.id) field2.value = hit.coordinate[axis2];
      field2.onchange = () => paint();
      return field2;
    });
    function paint() {
      const focus = layout.formAxis ? { [layout.formAxis]: formValue } : {};
      fixed.forEach((axis2, i) => {
        const field2 = selectors[i];
        const options = Array.from(field2.options);
        for (const option of options)
          option.disabled = !space.template.allows({
            ...focus,
            [axis2]: option.value
          });
        if (!options.some((o) => o.value === field2.value && !o.disabled))
          field2.value = options.find((o) => !o.disabled).value;
        focus[axis2] = field2.value;
      });
      renderMorphology(
        grid,
        { spaces: [space] },
        labels,
        isOpenList(space) ? void 0 : {
          focus,
          draftPattern: () => pattern.value,
          saved: (at) => {
            if (!existing || !binding.form) return;
            const ref = referenceKey({
              lexemeId: existing.id,
              spaceId: space.id,
              coordinate: at
            });
            const form = binding.form;
            if (!edit.hits.some((h) => h.ref === ref)) return;
            const active = form.value === ref && removed !== ref;
            return {
              active,
              removed: removed === ref,
              choose: () => {
                if (active) {
                  removed = ref;
                } else {
                  form.value = ref;
                  removed = "";
                  selected.clear();
                  pattern.value = space.get(at).pattern;
                  analysis.value = space.get(at).note ?? "";
                }
                paint();
              }
            };
          },
          selected: (at) => selected.has(key2(at)),
          toggle: (at) => {
            const id2 = key2(at);
            if (!selected.delete(id2)) selected.set(id2, at);
            describe();
          }
        }
      );
      previewLemma();
      describe();
    }
    paint();
  }
  function navigate(spaces) {
    spacesControl.replaceChildren();
    const hit = current() ?? edit?.data.facts.get(edit.hits[0]?.ref ?? "");
    const options = spaces.flatMap((s) => {
      const axis2 = s.template.axes.find(
        (a) => a.id === s.template.layout.formAxis
      );
      return axis2 ? axis2.values.filter((v) => s.template.allows({ [axis2.id]: v.id })).map((v) => ({
        space: s,
        value: v.id,
        title: label(axis2.id, v.id)
      })) : [{ space: s, value: "", title: name(s.template.id) }];
    });
    const start2 = options.findIndex(
      (o) => o.space.id === hit?.spaceId && (!o.value || o.value === hit.coordinate[o.space.template.layout.formAxis])
    );
    const pick = (index) => {
      const o = options[index];
      formValue = o.value;
      showSpace(o.space);
    };
    if (options.length > 1) {
      const picker = dropdown(
        spacesControl,
        "\u5F62\u5F0F",
        options.map((_, i) => String(i)),
        (id2) => options[Number(id2)].title
      );
      picker.selectedIndex = Math.max(0, start2);
      picker.onchange = () => pick(picker.selectedIndex);
    }
    pick(Math.max(0, start2));
  }
  function reset(requested) {
    const next = partsOf(tagControl.values());
    if (!requested && visible && parts.join() === next.join()) return;
    parts = next;
    partId = parts[0] ?? "";
    sidebar.replaceChildren();
    visible = !!partId;
    section.hidden = !visible;
    analysis.parentElement.hidden = !visible;
    if (!visible) {
      selected.clear();
      removed = "";
      activePart = "";
      if (feedback) feedback.hidden = true;
      return;
    }
    const hit = current() ?? edit?.data.facts.get(edit.hits[0]?.ref ?? "");
    const stored = existing?.morphology.find((s) => s.id === hit?.spaceId);
    const owner = stored ? workspaceOwner(registry, stored) : void 0;
    activePart = requested ?? (parts.includes(activePart) ? activePart : owner && parts.includes(owner) ? owner : partId);
    if (parts.length > 1)
      for (const id2 of parts) {
        const tab = sidebar.createEl("button", { text: name(id2) });
        tab.type = "button";
        tab.setAttribute("aria-current", String(id2 === activePart));
        tab.onclick = () => {
          if (id2 !== activePart) reset(id2);
        };
      }
    const saved = existing?.morphology ?? [];
    const spaces = registry.part(activePart).morphology.map((template) => {
      const scoped = workspaceSpace(registry, activePart, template.id);
      return saved.find((s) => s.id === scoped.id) ?? scoped;
    });
    if (binding.form)
      binding.form.onchange = () => {
        const item = current();
        pattern.value = item?.cell.pattern ?? initial;
        const addr = saved.find((s) => s.id === item?.spaceId);
        const part = addr && workspaceOwner(registry, addr);
        reset(part && parts.includes(part) ? part : partId);
        analysis.value = item?.cell.note ?? "";
      };
    navigate(spaces);
  }
  function previewLemma() {
    if (!visible || existing || !isOpenList(space) || !space.template.initialization)
      return;
    const cell3 = grid.querySelector("td[data-prototype]");
    if (cell3) cell3.textContent = lemma.value.trim();
  }
  lemma.oninput = () => {
    previewLemma();
    describe();
  };
  reset();
  const buttons = root.createEl("div");
  buttons.addClass("mousa-card-actions");
  buttons.append(box.button("\u53D6\u6D88", async () => {
  }));
  buttons.append(
    box.button(
      mode.kind === "create" ? "\u521B\u5EFA\u8BCD\u6761" : mode.standalone ? "\u4FDD\u5B58\u8BCD\u6761" : "\u4FDD\u5B58\u8BCD\u6761\u4E0E\u672C\u6B21\u5173\u8054",
      async () => {
        tagControl.commit();
        if (!visible) throw Error("\u8BF7\u6DFB\u52A0\u4E00\u4E2A\u8BCD\u6027\u6807\u7B7E\uFF0C\u4F8B\u5982\u540D\u8BCD\u6216\u52A8\u8BCD");
        const draft = {
          spaceId: space.id,
          coordinates: [...selected.values()],
          pattern: pattern.value.trim() || lemma.value.trim(),
          note: analysis.value.trim() || void 0
        };
        const tags2 = tagControl.values();
        for (const def of registry.part(partId).properties) {
          const hits = def.options.filter(
            (v) => tags2.includes(label(def.feature, v))
          );
          if (hits.length > 1)
            throw Error(`\u8BF7\u4E3A${label(def.feature)}\u4FDD\u7559\u4E00\u4E2A\u6807\u7B7E`);
        }
        if (mode.kind === "edit") {
          if (removed && selected.size !== 1)
            throw Error("\u6539\u683C\u9700\u8981\u9009\u62E9\u4E00\u4E2A\u7A7A\u683C\uFF0C\u6216\u518D\u70B9\u539F\u683C\u6062\u590D");
          const sense = binding.read();
          const changedPattern = pattern.value.trim() !== (current()?.cell.pattern ?? initial);
          const changedNote = analysis.value.trim() !== (current()?.cell.note ?? "");
          const otherSpace = current() && current()?.spaceId !== space.id;
          const writing = !!selected.size || !mode.hits.length && (!mode.standalone || isOpenList(space) && !!pattern.value.trim()) || !!(otherSpace && isOpenList(space) && (changedPattern || changedNote));
          const note = !mode.standalone && !writing && (current() || analysis.value.trim()) && analysis.value.trim() !== (current()?.cell.note ?? "") ? analysis.value.trim() : void 0;
          return mode.save({
            sense,
            lemma: lemma.value.trim(),
            // 新增同形只写入新格；没有选新格时，输入框直接编辑当前事实。
            pattern: !mode.standalone && !writing && pattern.value.trim() !== (current()?.cell.pattern ?? initial) ? pattern.value.trim() : void 0,
            tags: tags2,
            draft: writing ? draft : void 0,
            moveFrom: removed || void 0,
            note
          });
        }
        await mode.save(
          { lemma: lemma.value.trim(), tags: tags2, sense: binding.read() },
          draft
        );
      }
    )
  );
}

// src/adapters/obsidian/morphology.ts
var import_obsidian4 = require("obsidian");

// src/ui/morphology/inline-cell.ts
var InlineCells = class {
  constructor(actions) {
    this.actions = actions;
  }
  actions;
  targets = [];
  counts = /* @__PURE__ */ new Map();
  active;
  get editing() {
    return !!this.active;
  }
  bind = (td, ref) => {
    const key2 = JSON.stringify([
      ref.spaceId,
      coordinateKey(ref.coordinate),
      ref.field ?? "pattern"
    ]);
    const index = this.counts.get(key2) ?? 0;
    this.counts.set(key2, index + 1);
    const target2 = {
      td,
      ref,
      stop: { key: key2, index },
      value: td.dataset.value ?? td.textContent ?? ""
    };
    this.targets.push(target2);
    td.tabIndex = 0;
    td.style.cursor = "text";
    td.setAttribute(
      "aria-label",
      target2.value || (ref.field === "note" ? "\u586B\u5199\u5206\u6790" : "\u586B\u5199\u8BCD\u5F62")
    );
    td.onmousedown = (e) => e.stopPropagation();
    td.onclick = (e) => {
      e.stopPropagation();
      if (e.target === td) this.begin(target2);
    };
    td.onkeydown = (e) => {
      if (e.target === td && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        e.stopPropagation();
        this.begin(target2);
      }
    };
  };
  focus(stop) {
    const target2 = this.targets.find(
      (t) => t.stop.key === stop.key && t.stop.index === stop.index
    );
    if (target2) this.begin(target2);
  }
  begin(target2) {
    if (this.active) {
      const { input: input2, initial: initial2, cancel: cancel2 } = this.active;
      if (input2.readOnly || input2.value !== initial2) {
        input2.focus();
        this.actions.warn("\u8BF7\u5148\u6309 Enter \u4FDD\u5B58\u6216 Esc \u53D6\u6D88\u672C\u683C\u4FEE\u6539");
        return;
      }
      cancel2();
    }
    const { td, value: initial, ref } = target2;
    const analysis = ref.field === "note";
    const input = td.ownerDocument.createElement("input");
    input.type = "text";
    input.value = initial;
    input.spellcheck = false;
    input.size = Math.max(analysis ? 14 : 6, Array.from(initial).length + 1);
    input.style.cssText = "font:inherit;min-width:5em;max-width:18em";
    input.setAttribute(
      "aria-label",
      `${analysis ? "\u5206\u6790" : "\u8BCD\u5F62\u8868\u8FBE\u5F0F"}\uFF0C\u56DE\u8F66\u4FDD\u5B58\uFF0CEsc \u53D6\u6D88`
    );
    td.replaceChildren(input);
    let busy = false, confirm = false;
    const cancel = () => {
      td.textContent = initial || td.dataset.fallback || "";
      this.active = void 0;
    };
    this.active = { input, cancel, initial };
    input.oninput = () => {
      confirm = false;
      input.placeholder = "";
    };
    input.onkeydown = async (event) => {
      event.stopPropagation();
      if (event.isComposing || !["Enter", "Tab", "Escape"].includes(event.key))
        return;
      event.preventDefault();
      if (busy || event.repeat) return;
      if (event.key === "Escape") {
        cancel();
        td.focus();
        return;
      }
      const value = input.value.trim();
      const next = event.key === "Tab" ? this.targets[this.targets.indexOf(target2) + (event.shiftKey ? -1 : 1)] : void 0;
      if (value === initial) {
        cancel();
        if (next) this.begin(next);
        else td.focus();
        return;
      }
      if (!analysis && !value && (!confirm || event.key !== "Enter")) {
        confirm = true;
        input.placeholder = "\u518D\u6B21\u56DE\u8F66\u5220\u9664";
        this.actions.warn(
          `\u6E05\u7A7A\u300C${initial}\u300D\u4E5F\u4F1A\u5220\u9664\u672C\u683C\u8BF4\u660E\u3002\u518D\u6309 Enter \u786E\u8BA4\uFF0CEsc \u53D6\u6D88\u3002`
        );
        return;
      }
      busy = true;
      input.readOnly = true;
      try {
        await this.actions.save(ref, value, next?.stop);
        this.active = void 0;
        if (td.contains(input))
          td.textContent = value || td.dataset.fallback || "";
        target2.value = value;
        if (analysis) td.dataset.value = value;
        td.setAttribute(
          "aria-label",
          value || (analysis ? "\u586B\u5199\u5206\u6790" : "\u586B\u5199\u8BCD\u5F62")
        );
      } catch (error) {
        busy = false;
        confirm = false;
        input.readOnly = false;
        input.focus();
        this.actions.warn(
          error instanceof Error ? error.message : String(error)
        );
      }
    };
    input.focus();
    input.select();
  }
};

// src/application/document-session.ts
var DocumentDraft = class {
  constructor(original) {
    this.original = original;
    this.text = original.text;
    this.senseId = original.senseId;
  }
  original;
  text;
  senseId;
  pages = /* @__PURE__ */ new Map();
  /** 只用于提示已移除标签的草稿，不能用来自动恢复标签或推断本次分析。 */
  get editedParts() {
    return [...this.pages.keys()];
  }
  // 词性不同但模板相同的两个页面也不能共用输入。仅浏览页面不会建立任何记录。
  form(tag, spaceId) {
    return this.pages.get(tag)?.get(spaceId);
  }
  setForm(tag, form) {
    const page2 = this.pages.get(tag) ?? /* @__PURE__ */ new Map();
    page2.set(form.spaceId, structuredClone(form));
    this.pages.set(tag, page2);
  }
  clearForm(tag, spaceId) {
    const page2 = this.pages.get(tag);
    page2?.delete(spaceId);
    if (!page2?.size) this.pages.delete(tag);
  }
  /** 提交只枚举实际输入，不遍历用户曾经打开的所有表格。 */
  *edits() {
    for (const [part, page2] of this.pages)
      for (const form of page2.values()) yield { part, form };
  }
  get dirty() {
    return this.text !== this.original.text || this.senseId !== this.original.senseId || this.pages.size > 0;
  }
};

// src/adapters/markdown/workspace-save.ts
function inspect(raw, registry) {
  const split = checkedEntryBody(raw, registry);
  const { body, morphology: morphology2, identity } = split;
  return {
    split,
    note: { lexemeId: identity, text: body.replace(/\r\n/g, "\n"), morphology: morphology2 }
  };
}
function loadWorkspaceNote(raw, registry) {
  return inspect(raw, registry).note;
}
function applyEdits(data, draft, rules) {
  const { registry, spellings, name } = rules;
  const { tags } = workspaceTags(draft.text, true);
  for (const { part, form } of draft.edits()) {
    if (!tags.has(name(part)))
      throw Error(`\u8BF7\u6062\u590D #${name(part)} \u6807\u7B7E\u6216\u53D6\u6D88\u8BE5\u9875\u7684\u8F93\u5165`);
    let space = data.spaces.find((s) => s.id === form.spaceId);
    const owner = space && workspaceOwner(registry, space);
    const template = registry.part(part).morphology.find(
      (t) => space ? owner === part && t.id === space.template.id : workspaceSpace(registry, part, t.id).id === form.spaceId
    );
    if (!template) throw Error("\u8349\u7A3F\u7A7A\u95F4\u4E0E\u8BCD\u6027\u4E0D\u7B26");
    if (!space) {
      space = workspaceSpace(registry, part, template.id);
      data.spaces.push(space);
    }
    if (!form.pattern.trim()) throw Error(`\u8BF7\u586B\u5199 #${name(part)} \u7684\u8BCD\u5F62`);
    if (form.source) {
      const { at, move } = form.source;
      const old = space.get(at);
      if (!old) throw Error("\u539F\u683C\u5DF2\u4E0D\u5B58\u5728\uFF0C\u8BF7\u91CD\u65B0\u8F7D\u5165");
      const incoming = spellings(form.pattern);
      if (!incoming.size) throw Error("\u8BCD\u5F62\u62FC\u5199\u65E0\u6548");
      if (move) {
        if (isOpenList(space) || form.coordinates.length !== 1)
          throw Error("\u6539\u683C\u8BF7\u9009\u62E9\u4E00\u4E2A\u7A7A\u683C\uFF0C\u6216\u518D\u70B9\u539F\u683C\u6062\u590D");
        const to = form.coordinates[0];
        if (coordinateKey(at) === coordinateKey(to))
          throw Error("\u8BF7\u6307\u5B9A\u4E0D\u540C\u7684\u76EE\u6807\u683C\u4F4D");
        if (Object.values(data.views ?? {}).flat().some(
          (ref) => ref.spaceId === space.id && coordinateKey(ref.coordinate) === coordinateKey(at)
        ))
          throw Error("\u539F\u683C\u88AB\u5F62\u6001\u89C6\u56FE\u5F15\u7528\uFF0C\u4E0D\u80FD\u76F4\u63A5\u79FB\u52A8");
        space.correct(at, to, form.note, form.pattern.trim());
        continue;
      }
      if (isOpenList(space)) {
        if (form.coordinates.length)
          throw Error("\u5F00\u653E\u8BCD\u5F62\u4E0D\u5141\u8BB8\u79FB\u52A8\u5230\u5176\u4ED6\u683C\u4F4D");
        for (const cell3 of space.cells)
          if (cell3 !== old && [...spellings(cell3.pattern)].some((v) => incoming.has(v)))
            throw Error("\u62FC\u5199\u4E0E\u5176\u4ED6\u5F02\u5F62\u91CD\u590D\uFF0C\u8BF7\u6838\u5BF9\u539F\u578B\u548C\u5F02\u5F62");
      }
      if (old.pattern !== form.pattern.trim() || form.note !== void 0 && form.note !== (old.note ?? ""))
        space.correct(at, at, form.note, form.pattern.trim());
      if (!form.coordinates.length) continue;
    }
    if (isOpenList(space) && !space.cells.length && template.initialization) {
      const lemma = /^#\s+([^\r\n]+)/m.exec(draft.text)?.[1].trim();
      if (!lemma) throw Error("\u5F00\u653E\u8BCD\u5F62\u9700\u8981\u7528\u4E00\u7EA7\u6807\u9898\u586B\u5199\u8BCD\u5178\u5F62");
      const base = spellings(lemma), incoming = spellings(form.pattern);
      const same2 = base.size === incoming.size && [...base].every((k) => incoming.has(k));
      const { axis: axis2, value } = template.initialization;
      space.record([
        {
          coordinate: { [axis2]: value },
          pattern: same2 ? form.pattern : lemma,
          note: same2 ? form.note : void 0
        }
      ]);
      if (same2) continue;
    }
    if (recordDraft(data.spaces, form, spellings) === "covered")
      throw Error("\u6B64\u8BCD\u5F62\u5DF2\u6536\u5F55\uFF0C\u8BF7\u52FF\u91CD\u590D\u6DFB\u52A0");
  }
}
function saveWorkspaceNote(snapshot, current, draft, rules) {
  const { registry } = rules;
  if (current !== snapshot)
    throw Error("\u7B14\u8BB0\u5DF2\u5728\u5176\u4ED6\u7A97\u53E3\u4FEE\u6539\uFF0C\u672A\u8986\u76D6\u6587\u4EF6\uFF0C\u8349\u7A3F\u4ECD\u5728");
  const { note: loaded, split } = inspect(snapshot, registry);
  if (loaded.text !== draft.original.text)
    throw Error("\u5019\u9009\u4E0E\u6253\u5F00\u65F6\u7684\u6B63\u6587\u4E0D\u4E00\u81F4");
  if (workspaceTags(draft.text, true).warning) throw Error("\u8BF7\u5148\u4FEE\u6B63\u7B14\u8BB0\u5C5E\u6027");
  const ids2 = senses(draft.text).map((s) => s.id);
  const blocks = [...draft.text.matchAll(/\^sense-(\d+)[ \t]*$/gm)].map(
    (m) => m[1]
  );
  if (new Set(blocks).size !== blocks.length || new Set(ids2).size !== ids2.length)
    throw Error("\u4E49\u9879\u7F16\u53F7\u91CD\u590D");
  if (draft.senseId && !ids2.includes(draft.senseId))
    throw Error("\u5F53\u524D\u9009\u62E9\u7684\u4E49\u9879\u5DF2\u4E0D\u5B58\u5728");
  if (senses(snapshot).some((s) => !ids2.includes(s.id)))
    throw Error("\u5B9E\u9A8C\u7248\u6682\u4E0D\u5141\u8BB8\u5220\u9664\u5DF2\u4FDD\u5B58\u7684\u4E49\u9879\u7F16\u53F7");
  const nl = snapshot.includes("\r\n") ? "\r\n" : "\n";
  const visible = draft.text === loaded.text ? split.body : draft.text.replace(/\r?\n/g, nl);
  let joined = split.join(visible, current);
  if (!loaded.lexemeId && [...draft.edits()].some(({ form }) => form.source) && /^<!-- (?:mousa:(?:first|word)|lexis:form)\b/m.test(snapshot))
    throw Error("\u6B64\u8BCD\u6761\u542B\u5386\u53F2\u5F15\u7528\uFF0C\u8BF7\u5728\u539F\u7F16\u8F91\u5668\u4E2D\u7EA0\u9519");
  if (loaded.lexemeId) {
    for (const { form } of draft.edits()) {
      if (!form.source) continue;
      const base = { lexemeId: loaded.lexemeId, spaceId: form.spaceId };
      const ref = referenceKey({ ...base, coordinate: form.source.at });
      const old = loaded.morphology?.spaces.find((space) => space.id === form.spaceId)?.get(form.source.at);
      if (old && old.pattern !== form.pattern.trim()) {
        const before = rules.spellings(old.pattern), after = rules.spellings(form.pattern);
        for (const word of records(snapshot)) {
          if (word.label !== ref) continue;
          const matches = [...rules.spellings(word.form)].filter(
            (key2) => before.has(key2)
          );
          if (matches.length && !matches.some((key2) => after.has(key2)))
            throw Error(
              `\u65B0\u62FC\u5199\u65E0\u6CD5\u5339\u914D\u5DF2\u7ED1\u5B9A\u7684 ${word.form}\uFF0C\u8BF7\u4FDD\u7559\u539F\u62FC\u5199\u6216\u5148\u6838\u5BF9\u5173\u8054`
            );
        }
      }
      if (form.source.move && form.coordinates.length === 1)
        joined = moveReferences(
          joined,
          ref,
          referenceKey({ ...base, coordinate: form.coordinates[0] })
        );
    }
  }
  if (loaded.morphology) {
    const result2 = draft.editedParts.length ? editMorphology(
      joined,
      joined,
      registry,
      (data2) => applyEdits(data2, draft, rules)
    ) : joined;
    if (loaded.lexemeId) inspect(result2, registry);
    return result2;
  }
  if (!draft.editedParts.length) return joined;
  const data = { spaces: [] };
  applyEdits(data, draft, rules);
  const result = joined + (joined.endsWith(nl) ? "" : nl) + createMorphologyBlock(data, registry, nl) + nl;
  if (!readMorphology(result, registry))
    throw Error("\u5F62\u6001\u5757\u88AB\u6B63\u6587\u906E\u853D\uFF0C\u8BF7\u68C0\u67E5\u5C5E\u6027\u4E0E\u56F4\u680F");
  return result;
}

// src/adapters/markdown/workspace-cell.ts
function cellSource(raw) {
  const block = locateMorphology(raw);
  return block ? raw.slice(block.from, block.to) : void 0;
}
var comparableSource = (text2) => text2.replace(/\r\n/g, "\n").trimEnd();
function editWorkspaceCell(raw, source, ref, value, rules) {
  const block = cellSource(raw);
  if (block === void 0 || comparableSource(block) !== comparableSource(source))
    throw Error("\u8868\u683C\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u5F00\u8BCD\u6761\u6838\u5BF9\uFF0C\u672A\u8986\u76D6\u65B0\u5185\u5BB9");
  const { registry } = rules;
  const note = loadWorkspaceNote(raw, registry);
  const { spaceId, coordinate: coordinate2 } = ref;
  const space = note.morphology?.spaces.find((s) => s.id === spaceId);
  if (!space) throw Error("\u627E\u4E0D\u5230\u539F\u5F62\u6001\u7A7A\u95F4");
  const part = workspaceOwner(registry, space);
  if (!part) throw Error("\u65E0\u6CD5\u786E\u5B9A\u683C\u4F4D\u6240\u5C5E\u8BCD\u6027");
  const old = space.get(coordinate2);
  if (ref.field === "note") {
    if (!old || !isOpenList(space)) throw Error("\u627E\u4E0D\u5230\u53EF\u7F16\u8F91\u5206\u6790\u7684\u539F\u8BCD\u5F62");
    const analysis = value.trim();
    if (analysis === (old.note ?? "")) return raw;
    return editMorphology(raw, raw, registry, (data) => {
      const target2 = data.spaces.find((s) => s.id === spaceId);
      target2.correct(coordinate2, coordinate2, analysis);
    });
  }
  const pattern = value.trim();
  if (pattern === (old?.pattern ?? "")) return raw;
  if (pattern) {
    if (!old && isOpenList(space)) throw Error("\u8BF7\u5728\u5DE5\u4F5C\u53F0\u65B0\u589E\u5F02\u5F62");
    const draft = new DocumentDraft({ ...note, id: spaceId });
    draft.setForm(part, {
      spaceId,
      pattern,
      coordinates: old ? [] : [coordinate2],
      source: old ? { at: coordinate2, move: false } : void 0
    });
    return saveWorkspaceNote(raw, raw, draft, rules);
  }
  if (/^<!-- lexis:form\b/m.test(raw) || !note.lexemeId && /^<!-- mousa:(?:word|first)\b/m.test(raw))
    throw Error("\u5B58\u5728\u65E0\u6CD5\u9A8C\u8BC1\u7684\u5386\u53F2\u5F15\u7528\uFF0C\u4E0D\u80FD\u5220\u9664");
  if (note.lexemeId) {
    const key2 = referenceKey({ ...ref, lexemeId: note.lexemeId });
    if (records(raw).some((w) => w.label === key2))
      throw Error("\u6B64\u683C\u4F4D\u4ECD\u6709\u5173\u8054\u7684\u8BFE\u6587\u8BCD\u6B21\uFF0C\u4E0D\u80FD\u5220\u9664");
    if ([...originRecords(raw)].some(
      ({ origin: [kind, id2] }) => kind === "form" && id2 === key2
    ))
      throw Error("\u6B64\u683C\u4F4D\u4ECD\u6709\u9996\u89C1\u8BB0\u5F55\uFF0C\u4E0D\u80FD\u5220\u9664");
  }
  const result = editMorphology(raw, raw, registry, (data) => {
    const views = Object.values(data.views ?? {}).flat();
    if (views.some(
      (r) => r.spaceId === spaceId && coordinateKey(r.coordinate) === coordinateKey(coordinate2)
    ))
      throw Error("\u6B64\u683C\u4F4D\u88AB\u5F62\u6001\u89C6\u56FE\u5F15\u7528\uFF0C\u4E0D\u80FD\u5220\u9664");
    const target2 = data.spaces.find((s) => s.id === spaceId);
    target2.remove(coordinate2);
    if (!target2.cells.length && data.spaces.length > 1 && !views.some((v) => v.spaceId === spaceId))
      data.spaces.splice(data.spaces.indexOf(target2), 1);
  });
  const checked = loadWorkspaceNote(result, registry);
  if (!checked.morphology?.spaces.some((s) => s.cells.length) && !Object.keys(checked.morphology?.views ?? {}).length) {
    const range = locateMorphology(result);
    const start2 = result.lastIndexOf("\n", range.from - range.newline.length - 1) + 1;
    const end2 = result.indexOf("\n", range.to);
    return result.slice(0, start2) + (end2 < 0 ? "" : result.slice(end2 + 1));
  }
  return result;
}

// src/presentation/entry-tables.ts
function* entryTables(space, layout, expanded) {
  if (!space.cells.length) return;
  const {
    axes,
    layout: { rows: rows2, columns, slices, sections }
  } = space.template;
  if (!columns) return;
  const optional = axes.find((a) => a.id === columns)?.optionalValue;
  const group = [...slices, ...sections].find((id2) => layout.groups[id2]);
  const values = group ? axes.find((a) => a.id === group).values.map((v) => v.id) : [];
  const order = group ? layout.groups[group] : [];
  const groups = group ? [
    ...order.filter((v) => values.includes(v)),
    ...values.filter((v) => !order.includes(v))
  ] : [void 0];
  const seen = /* @__PURE__ */ new Set();
  for (const slice of projectSpace(space)) {
    const fixed = Object.fromEntries(
      Object.entries(slice.at).filter(([id2]) => id2 !== group)
    );
    const key2 = coordinateKey(fixed);
    if (seen.has(key2)) continue;
    seen.add(key2);
    const visible = slice.columns.filter((v) => expanded || v !== optional);
    yield {
      fixed,
      group,
      groups: groups.filter(
        (value) => !group || !value || space.template.allows({ ...fixed, [group]: value })
      ),
      rows: rows2,
      columns,
      visible,
      rowValues: slice.rows.filter(
        (value) => space.template.allows({ ...fixed, [rows2]: value })
      ),
      // 原位编辑也必须拿完整坐标，不能从表头译名或列下标反猜格位。
      address(row, outer, col) {
        return {
          ...fixed,
          ...group && outer ? { [group]: outer } : {},
          [rows2]: row,
          [columns]: col
        };
      }
    };
  }
}

// src/ui/morphology/entry-renderer.ts
function renderEntryTables(root, data, context2, layout, expanded, owner, bindCell) {
  const doc = root.ownerDocument;
  const label = (axis2, value) => featureLabel(context2.labels, context2.labels, axis2, value);
  const output = doc.createDocumentFragment();
  const filled = data.spaces.filter((s) => s.cells.length);
  const owners = new Set(filled.map((s) => owner(s.id)));
  const views = Object.fromEntries(
    Object.entries(data.views ?? {}).filter(
      ([, refs]) => refs.some(
        (ref) => filled.find((s) => s.id === ref.spaceId)?.get(ref.coordinate)
      )
    )
  );
  if (Object.keys(views).length) {
    const host = doc.createElement("div");
    renderMorphology(
      host,
      { ...data, views },
      context2.labels,
      void 0,
      true,
      bindCell
    );
    output.append(host);
  }
  for (const space of filled) {
    const part = owner(space.id);
    const prefix = part && owners.size > 1 ? context2.name(part) : "";
    if (!space.template.layout.columns) {
      const host = doc.createElement("div");
      renderMorphology(
        host,
        { spaces: [space] },
        context2.labels,
        void 0,
        false,
        bindCell
      );
      if (prefix) host.querySelector("table")?.createCaption().append(prefix);
      output.append(host);
      continue;
    }
    for (const model of entryTables(space, layout, expanded)) {
      let header2 = function(row, text2, scope = "col") {
        const th = doc.createElement("th");
        th.scope = scope;
        th.textContent = text2;
        row.append(th);
        return th;
      };
      var header = header2;
      const wrap = doc.createElement("div");
      wrap.style.overflowX = "auto";
      const table2 = doc.createElement("table");
      wrap.append(table2);
      output.append(wrap);
      table2.dataset.mousaProjection = "true";
      table2.style.cssText = "width:100%;white-space:nowrap";
      const title = [
        prefix,
        layout.titles.has(space.template.id) ? context2.name(space.template.id) : "",
        ...Object.entries(model.fixed).map(([a, v]) => label(a, v))
      ].filter(Boolean).join(" \xB7 ");
      if (title) table2.createCaption().textContent = title;
      const head = table2.createTHead();
      const top = head.insertRow();
      header2(top, label(model.rows)).rowSpan = model.group ? 2 : 1;
      const bottom = model.group ? head.insertRow() : top;
      for (const outer of model.groups) {
        if (model.group && outer)
          header2(top, label(model.group, outer), "colgroup").colSpan = model.visible.length;
        for (const col of model.visible)
          header2(bottom, label(model.columns, col));
      }
      const body = table2.createTBody();
      for (const row of model.rowValues) {
        const tr = body.insertRow();
        header2(tr, label(model.rows, row), "row");
        for (const outer of model.groups)
          for (const col of model.visible) {
            const coordinate2 = model.address(row, outer, col);
            if (!space.template.allows(coordinate2)) {
              unavailableCell(tr);
              continue;
            }
            const cell3 = space.get(coordinate2);
            const td = tr.insertCell();
            td.textContent = cell3?.pattern ?? "";
            if (cell3?.note) td.title = cell3.note;
            bindCell?.(td, { spaceId: space.id, coordinate: coordinate2 });
          }
      }
    }
  }
  root.replaceChildren(output);
}

// src/languages/ancient-greek/entry-layout.ts
var greekEntryLayout = {
  groups: {
    mood: ["indicative", "imperative", "subjunctive", "optative"],
    gender: ["masculine", "feminine", "neuter"]
  },
  titles: /* @__PURE__ */ new Set(["participle", "infinitive"])
};

// src/adapters/obsidian/morphology.ts
async function readEntryTemplate(app) {
  const file = app.vault.getAbstractFileByPath(templatePath);
  if (!(file instanceof import_obsidian4.TFile)) return;
  try {
    const template = await app.vault.read(file);
    expandTemplate(template, "\u03BB\u03CC\u03B3\u03BF\u03C2");
    return template;
  } catch {
    new import_obsidian4.Notice("\u8BCD\u6761\u6A21\u677F\u4E0D\u7B26\u5408\u683C\u5F0F\uFF0C\u672C\u6B21\u4F7F\u7528\u5185\u7F6E\u6A21\u677F");
    return;
  }
}
function registerMorphology(plugin, folder, dirty, saveHeadword) {
  const { app } = plugin;
  const vault = app.vault;
  plugin.addCommand({
    id: "new-structured-lexeme",
    name: "\u65B0\u5EFA\u7ED3\u6784\u5316\u8BCD\u6761",
    callback: () => {
      try {
        const context2 = greekContext();
        openMorphologyEditor(
          app,
          { ...context2, spellings: greekSpellings },
          {
            kind: "create",
            save: async (entry, draft) => {
              const lemma = entry.lemma.trim().normalize("NFC");
              entry.template = await readEntryTemplate(app);
              const raw = newEntryMarkdown(entry, draft);
              const path = folder + lemma + ".md";
              if (vault.getAbstractFileByPath(path))
                throw Error("\u5DF2\u6709\u540C\u540D\u8BCD\u6761\uFF0C\u8BF7\u6253\u5F00\u539F\u8BCD\u6761\u8865\u5145");
              const file = await vault.create(path, raw);
              await app.workspace.getLeaf("tab").openFile(file);
            }
          }
        );
      } catch (error) {
        problem(error);
      }
    }
  });
  const { workspace } = app;
  const isEntry = (path) => !!path?.startsWith(folder) && path.endsWith(".md");
  const actions = /* @__PURE__ */ new Map();
  const mounted = /* @__PURE__ */ new Map();
  let stopped = false, focusTurn = 0;
  const dual = "mousa-show-dual";
  const rules = { ...greekContext(), spellings: greekSpellings };
  const open = async (view) => {
    const file = view.file;
    if (!file || !isEntry(file.path)) return;
    if ([...mounted].some(
      ([el, state]) => view.containerEl?.contains(el) && state.cells.editing
    ))
      throw Error("\u8BF7\u5148\u4FDD\u5B58\u6216\u53D6\u6D88\u6B63\u5728\u7F16\u8F91\u7684\u683C\u4F4D");
    const path = file.path;
    await view.save();
    const raw = await vault.read(file);
    const check = () => {
      if (stopped || view.file !== file || file.path !== path || vault.getAbstractFileByPath(path) !== file || dirty(file, raw))
        throw Error("\u8BCD\u6761\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00");
    };
    check();
    const data = indexEntry(file, raw);
    openMorphologyEditor(app, rules, {
      kind: "edit",
      standalone: true,
      data,
      hits: [],
      save: async (changes) => {
        check();
        const { raw: updated, lemma } = editEntryMarkdown(data, changes);
        indexEntry(file, updated);
        if (await vault.read(file) !== raw)
          throw Error("\u7B14\u8BB0\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00");
        check();
        if (updated !== raw || lemma !== data.lexeme.lemma)
          await saveHeadword(file, raw, updated, lemma);
      }
    });
  };
  function sync() {
    if (stopped) return;
    const visible = /* @__PURE__ */ new Set();
    for (const { view } of workspace.getLeavesOfType?.("markdown") ?? []) {
      if (!(view instanceof import_obsidian4.MarkdownView) || !isEntry(view.file?.path) || !view.addAction)
        continue;
      visible.add(view);
      if (actions.get(view)?.parentElement) continue;
      actions.set(
        view,
        view.addAction(
          "notebook-pen",
          "\u6253\u5F00\u8BCD\u6761\u5DE5\u4F5C\u53F0",
          () => open(view).catch(problem)
        )
      );
    }
    for (const [v, button] of actions)
      if (!visible.has(v)) {
        button.remove();
        actions.delete(v);
      }
  }
  plugin.registerEvent(workspace.on("file-open", sync));
  plugin.registerEvent(workspace.on("layout-change", sync));
  workspace.onLayoutReady(sync);
  plugin.registerDomEvent(
    document,
    "pointerdown",
    () => {
      focusTurn++;
    },
    true
  );
  plugin.register(() => {
    stopped = true;
    for (const button of actions.values()) button.remove();
    mounted.clear();
  });
  plugin.addCommand({
    id: "edit-entry",
    name: "\u6253\u5F00\u8BCD\u6761\u5DE5\u4F5C\u53F0",
    checkCallback: (checking) => {
      const v = workspace.getActiveViewOfType(import_obsidian4.MarkdownView);
      if (!v || !isEntry(v.file?.path)) return false;
      if (!checking) void open(v).catch(problem);
      return true;
    }
  });
  plugin.registerMarkdownCodeBlockProcessor(
    morphologyLanguage,
    (source, el, ctx) => {
      try {
        const context2 = greekContext();
        if (ctx.frontmatter?.languagePack !== void 0)
          throw Error("\u65E7\u7248\u8BCD\u6761\u8BF7\u5148\u79BB\u7EBF\u8FC1\u79FB");
        const full = ctx.getSectionInfo?.(el)?.text;
        if (full) locateMorphology(full);
        let data = decodeMorphology(source, context2.registry);
        const file = isEntry(ctx.sourcePath) ? vault.getAbstractFileByPath(ctx.sourcePath) : null;
        if (!(file instanceof import_obsidian4.TFile)) {
          renderMorphology(el, data, context2.labels);
          return;
        }
        el.classList.add("mousa-entry-tables");
        const paint = () => {
          const cells = new InlineCells({
            warn: (message) => new import_obsidian4.Notice(message),
            save: async (ref, value, next) => {
              const view = workspace.getActiveViewOfType(import_obsidian4.MarkdownView);
              if (stopped || !file || !view || view.file !== file || !view.containerEl.contains(el) || !isEntry(file.path))
                throw Error("\u8BF7\u5728\u539F\u8BCD\u6761\u9875\u7F16\u8F91\u6B64\u683C");
              const turn = ++focusTurn;
              const raw = await vault.read(file);
              const updated = editWorkspaceCell(raw, source, ref, value, rules);
              indexEntry(file, updated);
              await vault.process(file, (current) => {
                if (stopped || view.file !== file || file.path !== ctx.sourcePath || current !== raw || dirty(file, raw))
                  throw Error("\u539F\u8BCD\u6761\u5DF2\u53D8\u5316\uFF0C\u672A\u8986\u76D6\u6587\u4EF6");
                return updated;
              });
              const result = cellSource(updated);
              if (stopped || result === void 0) return;
              const expected = comparableSource(result);
              const end2 = Date.now() + 1500;
              const resume = () => {
                if (stopped || view.file !== file || workspace.getActiveViewOfType(import_obsidian4.MarkdownView) !== view)
                  return;
                for (const [root, table2] of mounted) {
                  if (view.containerEl.contains(root) && table2.source === expected) {
                    if (turn === focusTurn && next && !table2.cells.editing)
                      table2.cells.focus(next);
                    return;
                  }
                }
                if (Date.now() < end2) {
                  window.requestAnimationFrame(resume);
                  return;
                }
                if (mounted.get(el)?.cells !== cells || cells.editing || !view.containerEl.contains(el))
                  return;
                source = result;
                data = decodeMorphology(result, context2.registry);
                paint();
                if (turn === focusTurn && next)
                  mounted.get(el)?.cells.focus(next);
              };
              window.requestAnimationFrame(resume);
            }
          });
          mounted.set(el, { source: comparableSource(source), cells });
          renderEntryTables(
            el,
            data,
            context2,
            greekEntryLayout,
            document.body.classList.contains(dual),
            (id2) => {
              const space = data.spaces.find((s) => s.id === id2);
              const owner = workspaceOwner(context2.registry, space);
              if (!owner) throw Error("\u5F62\u6001\u7A7A\u95F4\u7F3A\u5C11\u8BCD\u6027\u5F52\u5C5E\uFF0C\u8BF7\u5148\u79BB\u7EBF\u8FC1\u79FB");
              return owner;
            },
            cells.bind
          );
        };
        paint();
        const child = new import_obsidian4.MarkdownRenderChild(el);
        child.register(() => mounted.delete(el));
        ctx.addChild(child);
      } catch (error) {
        mounted.delete(el);
        const warning = el.ownerDocument.createElement("p");
        warning.setAttribute("role", "alert");
        warning.textContent = `Mo\xFBsa \u5F62\u6001\u5757\u8BFB\u53D6\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`;
        const raw = el.ownerDocument.createElement("pre");
        raw.textContent = source;
        el.replaceChildren(warning, raw);
      }
    }
  );
}

// src/ui/reading/coverage.ts
var import_obsidian5 = require("obsidian");
function mountCoverage(plugin, prefix) {
  const ws = plugin.app.workspace;
  const buttons = /* @__PURE__ */ new Map();
  const scope = "mousa-show-linked";
  let stopped = false;
  function sync() {
    if (stopped) return;
    const views = new Set(
      ws.getLeavesOfType("markdown").map((l) => l.view).filter(
        (v) => v instanceof import_obsidian5.MarkdownView && !!v.file?.path.startsWith(prefix)
      )
    );
    for (const [view, button] of buttons) {
      if (views.has(view) && button.parentElement) continue;
      button.remove();
      buttons.delete(view);
      if (!views.has(view)) view.contentEl.classList.remove(scope);
    }
    for (const view of views) {
      let update2 = function() {
        const enabled = view.contentEl.classList.contains(scope);
        button.classList.toggle("is-active", enabled);
        button.setAttribute("aria-pressed", String(enabled));
        button.setAttribute(
          "aria-label",
          enabled ? "\u5DF2\u9AD8\u4EAE\u6240\u6709\u5173\u8054\u8BCD\u6C47 \xB7 \u70B9\u51FB\u6062\u590D\u4EC5\u672C\u8BFE\u751F\u8BCD" : "\u9AD8\u4EAE\u6240\u6709\u5DF2\u5173\u8054\u8BCD\u6C47"
        );
      };
      var update = update2;
      if (buttons.has(view)) continue;
      const button = view.addAction("highlighter", "\u9AD8\u4EAE\u6240\u6709\u5DF2\u5173\u8054\u8BCD\u6C47", () => {
        view.contentEl.classList.toggle(scope);
        update2();
      });
      button.classList.add("mousa-coverage");
      buttons.set(view, button);
      update2();
    }
  }
  for (const event of [
    "file-open",
    "layout-change",
    "active-leaf-change"
  ])
    plugin.registerEvent(ws.on(event, sync));
  ws.onLayoutReady(sync);
  plugin.register(() => {
    stopped = true;
    for (const [view, button] of buttons) {
      view.contentEl.classList.remove(scope);
      button.remove();
    }
    buttons.clear();
  });
}

// src/adapters/obsidian/relation-graph.ts
var import_obsidian6 = require("obsidian");

// src/adapters/markdown/links.ts
function key(path) {
  return path.trim().split("/").pop().replace(/\.md$/, "").normalize("NFC");
}
function target(s) {
  return key(
    String(s || "").replace(/^\[\[/, "").split(/[\]#|]/)[0]
  );
}

// src/adapters/markdown/paradigm.ts
var stems = "03 Morphology/Stems/";
var paradigms = "03 Morphology/Paradigms/Verbs/";
var relations = "06 Relations/\u6784\u8BCD\u5173\u7CFB.md";
var systems = [
  "\u73B0\u5728\u7CFB\u7EDF",
  "\u5C06\u6765\u7CFB\u7EDF",
  "\u4E0D\u5B9A\u8FC7\u53BB\u7CFB\u7EDF",
  "\u5B8C\u6210\u7CFB\u7EDF",
  "\u5B8C\u6210\u4E2D\u88AB\u52A8\u7CFB\u7EDF",
  "\u4E0D\u5B9A\u8FC7\u53BB\u88AB\u52A8\u7CFB\u7EDF"
];
function rows(raw) {
  return raw.split(/\r?\n/).map((line) => {
    const cells = line.trim().split("|").map((x) => x.trim());
    const link = (i) => key(cells[i]?.match(/^\[\[([^\]|]+)\]\]$/)?.[1] || "");
    return {
      line,
      from: link(1),
      to: link(3),
      type: cells[2] || "",
      system: cells[4] || ""
    };
  });
}
var same = (a, b) => a.from === b.from && a.to === b.to && a.type === b.type && (a.type !== "follows_paradigm" || a.system === b.system);
function editEdge(raw, edge, add) {
  const { from, type, to, system } = edge;
  if (!from || from === to || [from, to, system].some((x) => /[\[\]|\r\n]/.test(x)))
    throw Error("\u8BF7\u6838\u5BF9\u5173\u7CFB\u7AEF\u70B9\u4E0E\u5F62\u6001\u7CFB\u7EDF");
  const data = rows(raw), lines = data.map((r) => r.line);
  const match = data.filter(
    (r) => r.from === from && r.type === type && (type === "follows_paradigm" ? r.system === system : r.to === to)
  );
  if (match.length > 1) throw Error("\u6709\u91CD\u590D\u7684\u6784\u8BCD\u5173\u7CFB\uFF0C\u8BF7\u5148\u6838\u5BF9\uFF1A" + from);
  const old = match[0];
  if (add && old?.to === to) return raw;
  if (!add && (!old || to && old.to !== to))
    throw Error("\u5173\u8054\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5");
  if (add && !to) throw Error("\u7F3A\u5C11\u5173\u7CFB\u76EE\u6807");
  const value = `| [[${from}]] | ${type} | [[${to}]] | ${system} |`;
  if (old) lines.splice(data.indexOf(old), 1, ...add ? [value] : []);
  else {
    let last = lines.findIndex(
      (l) => /^\s*\|\s*起点\s*\|\s*关系\s*\|\s*终点\s*\|/.test(l)
    );
    if (last < 0) last = data.findIndex((r) => r.from && r.to && r.type);
    if (last < 0) throw Error("\u6784\u8BCD\u5173\u7CFB\u7F3A\u5C11\u8868\u683C");
    while (lines[last + 1]?.trim().startsWith("|")) last++;
    lines.splice(last + 1, 0, value);
  }
  return lines.join(raw.includes("\r\n") ? "\r\n" : "\n");
}
function setEdge(raw, name, system, dest) {
  if (!dest && !rows(raw).some(
    (e) => e.from === name && e.type === "follows_paradigm" && e.system === system
  ))
    return raw;
  return editEdge(
    raw,
    { from: name, to: dest, type: "follows_paradigm", system },
    !!dest
  );
}
function routes(edges) {
  const out = /* @__PURE__ */ new Map();
  for (const e of edges) {
    if (!out.has(e.from)) out.set(e.from, []);
    out.get(e.from).push(e);
  }
  const result = [];
  for (const [name, own] of out) {
    const available = own.filter((e) => e.type === "has_stem").flatMap((s) => out.get(s.to) || []).filter((e) => ["has_root", "follows_paradigm"].includes(e.type));
    const inherited = available.filter(
      (e) => !own.some(
        (o) => o.type === e.type && (e.type === "has_root" ? o.to === e.to : o.system === e.system)
      )
    );
    const active = [...own, ...inherited];
    for (const e of active) {
      const conflict = e.type === "follows_paradigm" && active.some(
        (a) => a.type === e.type && a.system === e.system && a.to !== e.to
      );
      const redundant = e.from === name && available.some((a) => same({ ...a, from: name }, e)) && !available.some(
        (a) => a.type === "follows_paradigm" && e.type === a.type && e.system === a.system && a.to !== e.to
      );
      result.push({
        edge: { ...e, from: name },
        via: e.from === name ? void 0 : e.from,
        conflict,
        redundant
      });
    }
  }
  return result;
}
function parents(raw, name) {
  return routes(rows(raw).filter((r) => r.from && r.to)).filter(
    ({ edge }) => edge.from === key(name) && ["follows_paradigm", "has_feature"].includes(edge.type)
  ).map(({ edge, via }) => ({ ...edge, from: via || edge.from }));
}

// src/adapters/obsidian/relation-graph.ts
var GraphStore = class {
  constructor(app) {
    this.app = app;
  }
  app;
  file(path) {
    const f = this.app.vault.getAbstractFileByPath(path);
    if (!(f instanceof import_obsidian6.TFile)) throw Error("\u672A\u627E\u5230 " + path);
    return f;
  }
  // 范式命令仍会写关系表，须同时核对编辑缓冲区和磁盘快照。
  async check(raw) {
    const table2 = this.file(relations);
    if (this.app.workspace.getLeavesOfType?.("markdown").some(
      (l) => l.view instanceof import_obsidian6.MarkdownView && l.view.file === table2 && l.view.editor.getValue().replace(/\r\n/g, "\n") !== raw.replace(/\r\n/g, "\n")
    ))
      throw Error("\u8BF7\u5148\u4FDD\u5B58\u6784\u8BCD\u5173\u7CFB\u8868");
    if (await this.app.vault.read(table2) !== raw)
      throw Error("\u5173\u7CFB\u8868\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
    return table2;
  }
  async update(raw, next) {
    if (next === raw) return;
    const table2 = await this.check(raw);
    await this.app.vault.process(table2, (current) => {
      if (current !== raw) throw Error("\u5173\u7CFB\u8868\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
      return next;
    });
  }
};

// src/languages/ancient-greek/search-key.ts
var latin = {
  \u03B1: "a",
  \u03B2: "b",
  \u03B3: "g",
  \u03B4: "d",
  \u03B5: "e",
  \u03B6: "z",
  \u03B7: "e",
  \u03B8: "th",
  \u03B9: "i",
  \u03BA: "k",
  \u03BB: "l",
  \u03BC: "m",
  \u03BD: "n",
  \u03BE: "x",
  \u03BF: "o",
  \u03C0: "p",
  \u03C1: "r",
  \u03C3: "s",
  \u03C4: "t",
  \u03C5: "u",
  \u03C6: "ph",
  \u03C7: "kh",
  \u03C8: "ps",
  \u03C9: "o"
};
function searchKey(value) {
  return formKey(value).normalize("NFD").replace(/\p{M}/gu, "").replace(/[α-ω]/g, (c) => latin[c] || c);
}

// src/ui/lexicon/search.ts
function lexemeQuery(input) {
  const raw = input.trim();
  const prefix = raw.match(/\p{L}/gu)?.length === 1;
  const key2 = searchKey(raw);
  return {
    key: key2,
    matches: (candidateKey) => prefix ? candidateKey.startsWith(key2) : candidateKey.includes(key2)
  };
}

// src/ui/lexicon/form-table.ts
function markDual(root) {
  const tables = root.matches("table") ? [root] : root.querySelectorAll("table");
  for (const table2 of tables) {
    if (table2.dataset.mousaProjection) continue;
    const headers = Array.from(
      table2.rows[0]?.cells ?? [],
      (cell3) => cell3.textContent?.trim()
    );
    const dual = ["\u683C", "\u4EBA\u79F0"].includes(headers[0] || "") ? headers.indexOf("\u53CC\u6570") : -1;
    for (const row of Array.from(table2.rows)) {
      for (const cell3 of Array.from(row.cells)) {
        const hiddenColumn = cell3.cellIndex === dual;
        if (cell3.classList.contains("mousa-dual-cell") !== hiddenColumn)
          cell3.classList.toggle("mousa-dual-cell", hiddenColumn);
      }
    }
  }
}

// src/adapters/markdown/reading-text.ts
var greek = /\p{Script=Greek}/u;
var simple = /^(?:\p{Script=Greek}\p{M}*)+['’ʼ᾽᾿]?$/u;
var strip = (s) => s.replace(
  /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g,
  (_, name, alias) => alias ?? name.split("/").pop()
);
function cut(raw) {
  const clean = strip(
    raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(/^---\n[\s\S]*?\n---(?:\n|$)/, "").replace(/^(```|~~~).*\n[\s\S]*?^\1.*$/gm, "").replace(/<!--[^]*?-->/g, "").replace(/!\[.*?\]\(.*?\)/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
  );
  const rows2 = [];
  for (let line of clean.split("\n")) {
    line = line.replace(/^\s*(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+[.)]\s+)/, "").replace(/\s+\^[\w-]+\s*$/, "").replace(/[*_`]/g, "").trim();
    if (!line) continue;
    for (const m of line.matchAll(
      /[^.;;··!?…]+(?:[.;;··!?…]+[”’»\)\]]*)?|[.;;··!?…]+/gu
    ))
      if (m[0].trim()) rows2.push(m[0].trim());
  }
  return rows2;
}
function tokens(line) {
  const result = [];
  for (const m of line.matchAll(
    /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|(?:\p{Script=Greek}\p{M}*)+['’ʼ᾽᾿]?/gu
  )) {
    const form = m[2] ?? (m[1] ? strip(m[0]) : m[0]);
    if (!greek.test(form)) continue;
    result.push({
      start: m.index,
      end: m.index + m[0].length,
      form,
      target: m[1] || "",
      ordinal: result.length + 1
    });
  }
  for (let i = 1; i < result.length; i++) {
    const prev = result[i - 1], next = result[i];
    if (/^[ \t\u00a0\u3000]+$/.test(line.slice(prev.end, next.start)))
      prev.next = next.form;
  }
  return result;
}
function sentences(raw) {
  return [...raw.matchAll(/^(.+?) +\^(lx-[a-z0-9-]+) *$/gm)].map((m) => ({
    line: m[1],
    id: m[2],
    offset: m.index
  }));
}
function excerpt(raw, start2, end2) {
  const picked = [];
  for (const { line, id: id2, offset } of sentences(raw)) {
    const a = Math.max(0, start2 - offset), b = Math.min(end2 - offset, line.length);
    if (a >= b) continue;
    const visible = (pos) => {
      let n = pos;
      for (const w of tokens(line))
        if (w.target && pos > w.start) {
          const prefix = line.slice(w.start, w.end).lastIndexOf("|") + 1 || 2;
          n -= Math.min(pos, w.end) - w.start - Math.min(w.form.length, Math.max(0, pos - w.start - prefix));
        }
      return n;
    };
    const from = visible(a), to = visible(b), text2 = strip(line).slice(from, to);
    let linked = text2;
    for (const w of tokens(line).reverse())
      if (w.target) {
        const left = visible(w.start), right = visible(w.end);
        if (left >= from && right <= to)
          linked = linked.slice(0, left - from) + line.slice(w.start, w.end) + linked.slice(right - from);
      }
    if (text2.trim()) picked.push({ id: id2, text: linked, from, to });
  }
  return picked;
}

// markers.json
var markers_default = {
  \u540D\u8BCD: {
    id: "noun",
    color: "#4bb1fb",
    sample: "\u1F00\u03B3\u03C1\u03CC\u03C2"
  },
  \u52A8\u8BCD: {
    id: "verb",
    color: "#fca641",
    sample: "\u03BF\u1F30\u03BA\u03B5\u1FD6"
  },
  \u5F62\u5BB9\u8BCD: {
    id: "adj",
    color: "#3fc58c",
    sample: "\u03BA\u03B1\u03BB\u03CC\u03C2"
  },
  \u526F\u8BCD: {
    id: "adv",
    color: "#c87df5",
    sample: "\u1F00\u03B5\u03AF"
  },
  \u51A0\u8BCD: {
    id: "article",
    color: "#eb58c4",
    sample: "\u1F41"
  },
  \u4EE3\u8BCD: {
    id: "pron",
    color: "#38c4c6",
    sample: "\u1F10\u03B3\u03CE"
  },
  \u4ECB\u8BCD: {
    id: "prep",
    color: "#f06997",
    sample: "\u1F10\u03BD"
  },
  \u8FDE\u8BCD: {
    id: "conj",
    color: "#94c236",
    sample: "\u03BA\u03B1\u03AF"
  },
  \u5C0F\u54C1\u8BCD: {
    id: "particle",
    color: "#7e85f7",
    sample: "\u03B4\u03AD"
  },
  \u6570\u8BCD: {
    id: "number",
    color: "#c19955",
    sample: "\u03B4\u03CD\u03BF"
  },
  \u611F\u53F9\u8BCD: {
    id: "interj",
    color: "#f66757",
    sample: "\u1F66"
  },
  \u672A\u5206\u7C7B: {
    id: "other",
    color: "#9ca9b7",
    sample: "\u03BB\u03CC\u03B3\u03BF\u03C2"
  }
};

// src/application/lesson.ts
function occurrenceSense(entry, id2, word) {
  return word.target.match(/#\^sense-(\d+)$/)?.[1] || entry.occurrences.find(sameOccurrence(id2, word))?.sense || "01";
}
function lessonReadings(index, entry, w, id2, source, sense) {
  const data = entry.structured;
  const pick = entry.occurrences.find(sameOccurrence(id2, w))?.label;
  const unit = key(source);
  const newSense = !!unit && (target(entry.firstUnit) === unit || target(entry.senseUnits.get(sense)) === unit);
  return index.matches(w, id2).flatMap((hit) => {
    if (hit.entry !== entry || pick && hit.ref !== pick || !pick && hit.candidateOnly)
      return [];
    const fact = data.facts.get(hit.ref);
    const origin = data.origins.get(hit.ref);
    const fresh = origin && target(origin[2]) === unit;
    if (!newSense && !fresh) return [];
    const form = fact.cell.pattern;
    return [
      {
        form,
        order: entry.formOrder.get(formKey(form)) ?? Infinity,
        labels: [hit.label],
        origin: fresh ? origin[3] : id2
      }
    ];
  });
}
var Relations = class {
  constructor(examples2, lex2, grammar2) {
    this.examples = examples2;
    this.lex = lex2;
    this.grammar = grammar2;
    this.index = readingIndex(lex2);
    for (const doc of examples2) {
      const area = doc.raw.split(/^## 原文位置\s*$/m)[1]?.split(/^## /m)[0] || "";
      for (const hit of area.matchAll(
        /\[\[([^#\]\n]+)#\^(lx-[\w-]+)(?:\|[^\]\n]*)?\]\][ \t]*(?:·[ \t]*字符[ \t]*(\d+)[–—-](\d+))?/g
      )) {
        const name = key(hit[1]);
        if (!this.origins.has(name)) this.origins.set(name, []);
        this.origins.get(name).push({
          doc,
          span: {
            id: hit[2],
            from: hit[3] ? Number(hit[3]) - 1 : 0,
            to: hit[4] ? Number(hit[4]) : Infinity
          }
        });
      }
    }
  }
  examples;
  lex;
  grammar;
  index;
  origins = /* @__PURE__ */ new Map();
  // 区间为左闭右开，端点相接不算重叠。同一例句引用多个块只返回一次。
  find(name, ranges) {
    const hits = /* @__PURE__ */ new Map();
    for (const { doc, span: s } of this.origins.get(key(name)) || [])
      if (!ranges || ranges.some((r) => r.id === s.id && r.from < s.to && r.to > s.from))
        hits.set(doc.name, doc);
    return [...hits.values()];
  }
};
var start = "<!-- mousa:lesson -->";
var end = "<!-- /mousa:lesson -->";
function heading(id2) {
  const m = id2.match(/^ATH-(\d+)-(\d+)([AB])$/i);
  return m ? `Athenaze ${["", "I", "II"][Number(m[1])] || m[1]} \xB7 ${m[2]}${m[3].toUpperCase() === "A" ? "\u03B1" : "\u03B2"}` : id2;
}
function page(unit, body, date) {
  return `---
\u5355\u5143: ${JSON.stringify(unit)}
\u5B66\u4E60\u65E5\u671F: ${date}
---

# ${heading(unit)}

## \u4E00\u3001\u8BFE\u6587

${body}

${start}
${end}

## \u4E94\u3001\u4E2A\u4EBA\u7B14\u8BB0\u4E0E\u7591\u95EE

`;
}
function cell2(s) {
  return s.replace(/\|/g, "\\|").replace(/[\r\n]+/g, " ").trim() || "\u2014";
}
function table(head, rows2) {
  return [
    "| " + head.join(" | ") + " |",
    "|" + head.map(() => "---").join("|") + "|",
    ...rows2.map(
      (r) => "| " + r.map((v) => v === "" ? "" : cell2(v)).join(" | ") + " |"
    )
  ].join("\n");
}
function links(raw) {
  return [...raw.matchAll(/\[\[([^\]#|\n]+)/g)].map((m) => key(m[1]));
}
function vocabulary(name, db, rows2) {
  const entries = new Map(db.index.entries.map((e) => [key(e.name), e]));
  const docs = new Map(db.lex.map((d) => [key(d.name), d]));
  const words = /* @__PURE__ */ new Map();
  for (const { id: id2, line } of rows2)
    for (const w of tokens(line)) {
      const entry = w.target ? entries.get(target(w.target)) : db.index.resolveWord(w, id2)?.entry;
      if (!entry) continue;
      const sense = occurrenceSense(entry, id2, w);
      for (const declared of lessonReadings(
        db.index,
        entry,
        w,
        id2,
        name,
        sense
      )) {
        const k = key(entry.name), group = formKey(declared.form);
        if (!words.has(k)) words.set(k, /* @__PURE__ */ new Map());
        const forms = words.get(k);
        if (!forms.has(group)) {
          forms.set(group, {
            form: declared.form,
            order: declared.order,
            senses: /* @__PURE__ */ new Set(),
            analyses: /* @__PURE__ */ new Set(),
            origins: /* @__PURE__ */ new Set()
          });
        }
        const row = forms.get(group);
        row.senses.add(sense);
        row.origins.add(declared.origin);
        for (const label of declared.labels) row.analyses.add(label);
      }
    }
  const groups = /* @__PURE__ */ new Map();
  for (const [k, forms] of words) {
    const doc = docs.get(k);
    const item = entries.get(k);
    const pos = String(item.pos || "\u672A\u5206\u7C7B").trim();
    if (!groups.has(pos)) groups.set(pos, []);
    const list2 = senses(doc.raw);
    let first = true;
    for (const row of [...forms.values()].sort((a, b) => a.order - b.order)) {
      const gloss = [...row.senses].map((id2) => {
        const s = list2.find((x) => x.id === id2);
        return s?.zh || s?.en || "";
      }).filter(Boolean);
      const line = [
        first ? `[[${doc.name}]]` : "",
        row.form,
        [...new Set(gloss)].join("\uFF1B") || "\u2014",
        [...row.analyses].join("\uFF1B") || "\u2014",
        [...row.origins].map((id2) => `[[#^${id2}|\u539F\u53E5]]`).join("\u3001")
      ];
      if (pos === "\u540D\u8BCD")
        line.push(
          first ? String(item.structured.gender || "\u2014") : "",
          first ? String(item.structured.declension || "\u2014") : ""
        );
      groups.get(pos).push(line);
      first = false;
    }
  }
  const headers = ["\u8BCD\u6761", "\u8BCD\u5F62", "\u91CA\u4E49", "\u5206\u6790", "\u51FA\u5904"];
  return [.../* @__PURE__ */ new Set([...Object.keys(markers_default), ...groups.keys()])].filter((p) => groups.has(p)).map(
    (p) => `### ${p}

` + table(
      p === "\u540D\u8BCD" ? [...headers, "\u6027", "\u53D8\u683C\u6CD5"] : headers,
      groups.get(p)
    )
  ).join("\n\n") || "\u6682\u65E0\u8BB0\u5F55\u3002";
}
function summarize(name, raw, db) {
  if (raw.split(start).length !== 2 || raw.split(end).length !== 2 || raw.indexOf(end) < raw.indexOf(start) || !/^## [五六]、个人笔记与疑问[ \t]*$/m.test(raw.slice(raw.indexOf(end))))
    return raw;
  const before = raw.slice(0, raw.indexOf(start)), after = raw.slice(raw.indexOf(end)).replace(
    /^(<!-- \/mousa:lesson -->\s*)## 六、个人笔记与疑问/m,
    "$1## \u4E94\u3001\u4E2A\u4EBA\u7B14\u8BB0\u4E0E\u7591\u95EE"
  );
  const rows2 = sentences(before);
  const src = (x) => target(x.meta.\u9996\u89C1\u5355\u5143) === key(name) || target(x.meta.\u9996\u89C1\u4F8B\u53E5) === key(name);
  const words = vocabulary(name, db, rows2);
  const examples2 = db.find(name);
  const exampleNames = new Set(examples2.map((e) => key(e.name))), byExample = new Set(examples2.flatMap((e) => links(e.raw)));
  const grammar2 = db.grammar.filter(
    (g) => src(g) || links(before + after).includes(key(g.name)) || byExample.has(key(g.name)) || links(g.raw).some((k) => exampleNames.has(k))
  ).map((g) => `- [[${g.name}]]`);
  const selections = examples2.map((e) => {
    const quote = strip(
      (e.raw.split(/^## 原句\s*$/m)[1] || "").split(/^## /m)[0].replace(/<!--[^]*?-->/g, "").trim().replace(/\s+/g, " ")
    );
    return `- [[${e.name}]]${quote ? "\u3000" + quote : ""}`;
  });
  const body = [
    "## \u4E8C\u3001\u672C\u8BFE\u751F\u8BCD",
    words,
    "## \u4E09\u3001\u672C\u8BFE\u8BED\u6CD5",
    grammar2.join("\n") || "\u6682\u65E0\u5173\u8054\u8BED\u6CD5\u3002",
    "## \u56DB\u3001\u91CD\u70B9\u4F8B\u53E5",
    selections.join("\n") || "\u5C1A\u672A\u6458\u5F55\u3002"
  ].join("\n\n");
  return before + start + "\n\n" + body + "\n\n" + after;
}

// src/ui/reading/interaction.ts
var markers = markers_default;
var colors = Object.fromEntries(
  Object.entries(markers).map(([label, item]) => [label, item.id])
);
function highlightData(entry, source, fresh = !!entry && target(entry.firstUnit) === key(source)) {
  return {
    class: `mousa-form-highlight${fresh ? " mousa-new" : ""}`,
    "data-mousa-pos": entry ? colors[String(entry.pos || "").trim()] || "other" : "unknown"
  };
}
function wordData(index, source, id2, word) {
  const hit = index.resolveWord(word, id2);
  const entry = word.target ? index.entries.find((e) => key(e.name) === target(word.target)) : hit?.entry;
  const anchor = word.target.includes("#") ? word.target.slice(word.target.indexOf("#")) : "";
  const file = entry ? `02 Lexicon/${entry.name}.md` : "";
  return {
    ...highlightData(
      entry,
      source,
      entry && lessonReadings(
        index,
        entry,
        word,
        id2,
        source,
        occurrenceSense(entry, id2, word)
      ).length > 0
    ),
    "data-mousa-key": `${id2}:${word.ordinal}:${word.form}`,
    "data-mousa-file": file,
    "data-mousa-form": word.form,
    "data-mousa-analysis": hit?.entry === entry ? hit?.label || "" : "",
    "data-mousa-anchor": anchor,
    "data-mousa-from": String(word.start),
    "data-mousa-to": String(word.end),
    "data-mousa-id": id2
  };
}
function waves(db, source, row) {
  const spans = (db.origins.get(key(source)) || []).map((x) => x.span).filter((s) => s.id === row.id && s.from < row.line.length && s.to > s.from).sort((a, b) => a.from - b.from);
  const out = [];
  for (const span of spans) {
    const to = Math.min(row.line.length, span.to), prev = out.at(-1);
    if (prev && span.from <= prev.to) prev.to = Math.max(prev.to, to);
    else out.push({ from: Math.max(0, span.from), to });
  }
  return out;
}
function locate(raw, pick) {
  const rows2 = sentences(raw);
  const offset = (p) => {
    const found = rows2.filter((r) => r.id === p.id);
    if (found.length !== 1 || found[0].line !== p.line || p.at < 0 || p.at > p.line.length)
      throw Error("\u539F\u53E5\u53D1\u751F\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
    return found[0].offset + p.at;
  };
  const a = offset(pick.first), z = offset(pick.last);
  if (z <= a) throw Error("\u9009\u533A\u4F4D\u7F6E\u65E0\u6548\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
  return { a, z, rows: rows2, row: rows2.find((r) => r.id === pick.first.id) };
}
function selectedWord(pick) {
  if (pick.first.id !== pick.last.id) return;
  const matches = tokens(pick.first.line).filter(
    (w) => w.start < pick.last.at && w.end > pick.first.at
  );
  return matches.length === 1 ? matches[0] : void 0;
}
function pickWord(source, row, el) {
  const { line, id: id2 } = row;
  return {
    source,
    first: { line, id: id2, at: Number(el.dataset.mousaFrom) },
    last: { line, id: id2, at: Number(el.dataset.mousaTo) }
  };
}
function selectionFromDOM(range, blocks) {
  const endPoint = (node, n, end2 = false) => {
    const el = (node.nodeType === 1 ? node : node.parentElement)?.closest("[data-mousa-block]");
    const info = el && blocks.get(el);
    if (!el || !info) return;
    const before = el.ownerDocument.createRange();
    before.selectNodeContents(el);
    before.setEnd(node, n);
    const length = before.toString().length;
    const positions = info.positions;
    const at = positions ? end2 && length ? (positions[length - 1] ?? length - 1) + 1 : positions[length] ?? info.row.line.length : length;
    return {
      root: el.closest(".markdown-preview-view") || el.getRootNode(),
      source: info.source,
      point: {
        line: info.row.line,
        id: info.row.id,
        at
      }
    };
  };
  const a = endPoint(range.startContainer, range.startOffset), z = endPoint(range.endContainer, range.endOffset, true);
  if (!a || !z || a.source !== z.source || a.root !== z.root) return;
  return { source: a.source, first: a.point, last: z.point };
}

// src/ui/reading/reading-renderer.ts
function projection(line) {
  const text2 = strip(line), positions = [];
  let cursor = 0;
  for (const m of line.matchAll(
    /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g
  )) {
    for (; cursor < m.index; cursor++) positions.push(cursor);
    const shown = m[2] ?? m[1], start2 = m.index + (m[2] === void 0 ? 2 : m[0].lastIndexOf("|") + 1);
    for (let i = 0; i < shown.length; i++) positions.push(start2 + i);
    cursor = m.index + m[0].length;
  }
  for (; cursor < line.length; cursor++) positions.push(cursor);
  return { text: text2, positions };
}
function plan(index, source, row, db) {
  const map = projection(row.line);
  const code = [...row.line.matchAll(/`+[^`]*`+/g)];
  const words = tokens(row.line).filter(
    (w) => simple.test(w.form) && !code.some(
      (m) => w.start >= m.index && w.start < m.index + m[0].length
    )
  ).map((word) => {
    const prefix = word.target ? row.line.slice(word.start, word.end).lastIndexOf("|") + 1 || 2 : 0;
    const raw = word.start + prefix;
    const start2 = map.positions.indexOf(raw);
    return {
      word,
      start: start2,
      end: start2 + word.form.length,
      raw,
      attrs: wordData(index, source, row.id, word)
    };
  }).filter((w) => w.start >= 0);
  return { ...map, words, spans: db ? waves(db, source, row) : [] };
}
function renderBlock(el, index, source, hooks, row, db) {
  const noop = () => {
  };
  if (el.closest("a,pre,code,.metadata-container,.mousa-form-highlight") || el.querySelector(".mousa-form-highlight") || el.hasAttribute("data-mousa-block"))
    return noop;
  const doc = el.ownerDocument, content = el.textContent || "";
  let visible = "";
  const walker = doc.createTreeWalker(el, 4), leaves = [];
  let offset = 0;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const skip = node.parentElement?.closest(
      "code,pre,textarea,button,script,style,.metadata-container,.mousa-hover-card,.internal-embed,a:not(.internal-link)"
    );
    if (!skip) leaves.push({ node, offset });
    visible += skip ? "\xB7".repeat(node.length) : node.data;
    offset += node.length;
  }
  const current = row ?? { id: "", line: visible, offset: 0 };
  const model = plan(index, source, current, db);
  if (row && content.trimEnd() !== model.text.trimEnd()) return noop;
  const undo = [];
  if (row) el.dataset.mousaBlock = row.id;
  function append(parent, from, to) {
    let at = from;
    for (const s of model.spans) {
      const left = Math.max(s.from, from), right = Math.min(to, s.to);
      if (left >= right) continue;
      if (left > at)
        parent.appendChild(doc.createTextNode(content.slice(at, left)));
      const wave = doc.createElement("span");
      wave.className = "mousa-example";
      wave.textContent = content.slice(left, right);
      parent.appendChild(wave);
      at = right;
    }
    if (at < to) parent.appendChild(doc.createTextNode(content.slice(at, to)));
  }
  for (const { node, offset: offset2 } of leaves) {
    const anchor = node.parentElement?.closest("a");
    const dest = anchor?.dataset.href;
    const file = dest && hooks.link(dest.split("#")[0]);
    if (anchor && (!file || anchor.textContent !== node.data || !simple.test(node.data)))
      continue;
    const end2 = offset2 + node.length;
    const original = anchor || node, frag = doc.createDocumentFragment();
    let at = offset2;
    for (const item of model.words) {
      if (item.start < offset2 || item.end > end2) continue;
      const attrs = file ? wordData(index, source, current.id, {
        ...item.word,
        target: file.slice("02 Lexicon/".length, -3) + (dest?.includes("#") ? dest.slice(dest.indexOf("#")) : "")
      }) : item.attrs;
      if (!attrs["data-mousa-file"] && (!row || item.word.target)) continue;
      append(frag, at, item.start);
      const mark = doc.createElement("span");
      for (const [k, v] of Object.entries(attrs)) mark.setAttribute(k, v);
      append(mark, item.start, item.end);
      hooks.bind(mark, pickWord(source, current, mark));
      frag.append(mark);
      at = item.end;
    }
    if (at === offset2 && !model.spans.some((s) => s.from < end2 && s.to > offset2))
      continue;
    append(frag, at, end2);
    const nodes = Array.from(frag.childNodes);
    original.replaceWith(frag);
    undo.push(() => {
      if (!nodes[0]?.parentNode) return;
      nodes[0].replaceWith(original);
      for (const n of nodes.slice(1)) n.remove();
    });
  }
  return () => {
    if (row) delete el.dataset.mousaBlock;
    for (const restore of undo) restore();
  };
}

// src/application/source-index.ts
var SourceIndex = class {
  blocks = /* @__PURE__ */ new Map();
  counts = /* @__PURE__ */ new Map();
  readings = /* @__PURE__ */ new Map();
  constructor(paths) {
    for (const path of paths) {
      const name = key(path).toLowerCase();
      this.counts.set(name, (this.counts.get(name) ?? 0) + 1);
    }
  }
  add(path, raw) {
    const name = key(path).toLowerCase();
    this.readings.set(name, (this.readings.get(name) ?? 0) + 1);
    if (!raw.includes(start)) return;
    for (const { id: id2 } of sentences(raw.split(start)[0]))
      this.blocks.set(id2, this.blocks.has(id2) ? null : path);
  }
  // 只处理 Moûsa 写入的单行属性和「原文位置」，不碰译文、正文链接、个人笔记及词形分析。
  // 返回 null 表示有锚点但无法安全决定来源；跨句例句必须全部指向同一篇课文。
  repair(raw, example, originsOnly = false) {
    const head = raw.match(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---(?=\r?\n|$)/)?.[0];
    if (!head) return raw;
    if (!example)
      raw = raw.replace(/^<!-- mousa:first (.+) -->$/gm, (line, text2) => {
        const data = parseOrigin(text2);
        if (!data) return line;
        const [kind, ref, prev2, id2, ordinal] = data;
        const path2 = this.blocks.get(id2);
        if (!path2 || /[#|\[\]"']/.test(path2)) return line;
        const name2 = key(path2).toLowerCase();
        if (this.readings.get(name2) !== 1) return line;
        const dest = prev2.includes("/") || this.counts.get(name2) !== 1 ? path2.slice(0, -3) : path2.split("/").pop().slice(0, -3);
        return encodeOrigin([kind, ref, dest, id2, ordinal]);
      });
    if (originsOnly) return raw;
    const area = example ? raw.match(/^## 原文位置[ \t]*\r?\n[\s\S]*?(?=^## |(?![\s\S]))/m)?.[0] : head.match(/^首见例句:[^\r\n]*/m)?.[0];
    if (!area) return raw;
    const link = /\[\[([^\]#|\r\n]+)#\^(lx-[\w-]+)(?=\||\]\])/g;
    const hits = [...area.matchAll(link)];
    if (!hits.length) return raw;
    const path = this.blocks.get(hits[0][2]);
    if (!path || hits.some((m) => this.blocks.get(m[2]) !== path)) return null;
    const name = key(path);
    if (this.readings.get(name.toLowerCase()) !== 1 || /[#|\[\]"']/.test(path))
      return null;
    const redirect = (old) => {
      const full = old.includes("/") || this.counts.get(name.toLowerCase()) !== 1 ? path.slice(0, -3) : path.split("/").pop().slice(0, -3);
      return full + (old.endsWith(".md") ? ".md" : "");
    };
    const unit = example ? "\u6765\u6E90\u5355\u5143" : "\u9996\u89C1\u5355\u5143";
    const field2 = new RegExp(
      `^(${unit}:[ \\t]*["']?\\[\\[)([^#|\\]\\r\\n]+)(?=\\||\\]\\])`,
      "m"
    );
    const prev = head.match(field2)?.[2];
    if (prev && key(prev) !== name && !hits.some((m) => key(m[1]) === key(prev)))
      return null;
    const fixed = area.replace(
      link,
      (_, old, id2) => `[[${redirect(old)}#^${id2}`
    );
    const body = example ? raw.slice(head.length).replace(area, () => fixed) : raw.slice(head.length);
    const header = example ? head : head.replace(area, () => fixed);
    return header.replace(field2, (_, prefix, old) => prefix + redirect(old)) + body;
  }
};

// src/adapters/obsidian/editor-bridge.ts
var import_view2 = require("@codemirror/view");
var import_state = require("@codemirror/state");
var import_obsidian7 = require("obsidian");
function readLine(doc, at, corpus = false) {
  const line = doc.lineAt(at);
  if (corpus) {
    if (/^(#|---|<!--|```|~~~|\s*[-*] \[\[.*#\^lx-)/.test(line.text)) return;
    return { id: "", line: line.text, offset: line.from };
  }
  const row = sentences(line.text)[0];
  if (!row) return;
  return { ...row, offset: line.from };
}
var skipped = /* @__PURE__ */ new WeakMap();
function excludedLines(doc) {
  const cached = skipped.get(doc);
  if (cached) return cached;
  const lines = /* @__PURE__ */ new Set();
  let fence = "", yaml = false, comment = false;
  for (let i = 1; i <= doc.lines; i++) {
    const s = doc.line(i).text.trim();
    if (i === 1 && s === "---") yaml = true;
    if (yaml) {
      lines.add(i);
      if (i > 1 && s === "---") yaml = false;
      continue;
    }
    if (fence) {
      lines.add(i);
      if (s.startsWith(fence)) fence = "";
      continue;
    }
    if (comment || s.includes("<!--")) {
      lines.add(i);
      comment = !s.includes("-->");
      continue;
    }
    fence = s.match(/^(?:`{3,}|~{3,})/)?.[0] || "";
    if (fence) lines.add(i);
  }
  skipped.set(doc, lines);
  return lines;
}
function editorBridge(host) {
  const refresh = import_state.StateEffect.define();
  const views = /* @__PURE__ */ new Set();
  const infoFor = (view) => view.state.field(import_obsidian7.editorInfoField, false);
  function decorate(view) {
    const source = infoFor(view)?.file?.path, db = host.db();
    const corpus = source?.startsWith("07 Corpus/Sentences/");
    if (!source || !source.startsWith("01 Reading/") && !corpus || !db)
      return import_view2.Decoration.none;
    const excluded = corpus ? excludedLines(view.state.doc) : void 0;
    const marks = [];
    let last = -1;
    for (const visible of view.visibleRanges) {
      for (let p = visible.from; p <= visible.to; ) {
        const line = view.state.doc.lineAt(p);
        p = line.to + 1;
        if (line.number <= last) continue;
        last = line.number;
        if (excluded?.has(last)) continue;
        const row = readLine(view.state.doc, line.from, corpus);
        if (!row) continue;
        const model = plan(db.index, source, row, db);
        for (const { word, raw, attrs } of model.words) {
          if ((corpus || word.target) && !attrs["data-mousa-file"]) continue;
          const { class: cls, ...attributes } = attrs;
          marks.push(
            import_view2.Decoration.mark({ class: cls, attributes }).range(
              line.from + raw,
              line.from + raw + word.form.length
            )
          );
        }
        for (const span of model.spans) {
          const from = model.positions[span.from], to = model.positions[Math.min(span.to, model.positions.length) - 1];
          if (from !== void 0 && to !== void 0 && from <= to)
            marks.push(
              import_view2.Decoration.mark({ class: "mousa-example" }).range(
                line.from + from,
                line.from + to + 1
              )
            );
        }
      }
    }
    return import_view2.Decoration.set(marks, true);
  }
  const hit = (event) => event.target?.closest(".mousa-form-highlight");
  const extension = import_view2.ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.view = view;
        this.syncTables();
        views.add(view);
        this.decorations = decorate(view);
      }
      view;
      decorations = import_view2.Decoration.none;
      timer;
      dragging = false;
      // 实时预览的表格是异步生成的组件。只在词条编辑器观察其结构和文本变化，
      // 不监听 class，避免我们自己添加的展示类再次触发观察器。
      tableObserver;
      syncTables() {
        const root = this.view.contentDOM;
        if (!infoFor(this.view)?.file?.path.startsWith("02 Lexicon/")) {
          this.tableObserver?.disconnect();
          this.tableObserver = void 0;
          return;
        }
        if (this.tableObserver) return;
        const Observer = root.ownerDocument.defaultView.MutationObserver;
        this.tableObserver = new Observer(() => markDual(root));
        this.tableObserver.observe(root, {
          childList: true,
          subtree: true,
          characterData: true
        });
        markDual(root);
      }
      destroy() {
        this.tableObserver?.disconnect();
        views.delete(this.view);
        this.view.dom.ownerDocument.defaultView.clearTimeout(this.timer);
      }
      update(u) {
        this.syncTables();
        if (u.docChanged || u.viewportChanged || infoFor(u.view)?.file?.path !== u.startState.field(import_obsidian7.editorInfoField, false)?.file?.path || u.transactions.some((t) => t.effects.some((e) => e.is(refresh))))
          this.decorations = decorate(this.view);
        if (u.docChanged || u.selectionSet) {
          this.view.dom.ownerDocument.defaultView.clearTimeout(this.timer);
          if (!this.dragging && !u.docChanged && !this.view.state.selection.main.empty)
            this.schedule();
          else if (this.view.hasFocus) host.close();
        }
      }
      // 等编辑器提交选区后再读取，工具栏鼠标按下时不夺走编辑焦点。
      schedule() {
        const v = this.view;
        v.dom.ownerDocument.defaultView.clearTimeout(this.timer);
        this.timer = v.dom.ownerDocument.defaultView.setTimeout(() => {
          const info = infoFor(v), source = info?.file?.path;
          const { main, ranges } = v.state.selection;
          if (!v.hasFocus || !info?.editor || !source?.startsWith("01 Reading/") || ranges.length !== 1 || main.empty)
            return;
          const a = readLine(v.state.doc, main.from), z = readLine(v.state.doc, main.to);
          const rect = v.coordsAtPos(main.head);
          if (!a || !z || !rect) return;
          host.selection(
            v.dom,
            {
              source,
              first: {
                ...a,
                at: Math.min(a.line.length, main.from - a.offset)
              },
              last: { ...z, at: Math.min(z.line.length, main.to - z.offset) }
            },
            new v.dom.ownerDocument.defaultView.DOMRect(
              rect.left,
              rect.top,
              rect.right - rect.left,
              rect.bottom - rect.top
            ),
            info
          );
        }, 90);
      }
    },
    {
      decorations: (p) => p.decorations,
      eventHandlers: {
        mousedown() {
          this.dragging = true;
          host.close();
        },
        mouseup() {
          this.dragging = false;
          this.schedule();
        },
        mouseover(e, v) {
          const el = hit(e), info = infoFor(v), source = info?.file?.path;
          if (!el || !info?.editor || !source || e.buttons || !v.state.selection.main.empty)
            return;
          const row = readLine(
            v.state.doc,
            v.posAtDOM(el),
            source.startsWith("07 Corpus/Sentences/")
          );
          if (row && row.id === el.dataset.mousaId)
            host.hover(el, pickWord(source, row, el), info);
        },
        mouseout(e) {
          const el = hit(e);
          if (el && !el.contains(e.relatedTarget))
            host.leave(el);
        },
        click(e, v) {
          const file = hit(e)?.dataset.mousaFile, source = infoFor(v)?.file?.path;
          if (!file || !source || !(e.ctrlKey || e.metaKey) || !v.state.selection.main.empty)
            return false;
          e.preventDefault();
          host.jump(file + (hit(e)?.dataset.mousaAnchor || ""), source);
          return true;
        }
      }
    }
  );
  return {
    extension,
    refresh: () => {
      for (const v of views) v.dispatch({ effects: refresh.of() });
    }
  };
}

// src/ui/reading/reader-frame-geometry.ts
function overlayAnchorFor(element) {
  let anchor = element;
  while (anchor.ownerDocument.defaultView?.frameElement) {
    anchor = anchor.ownerDocument.defaultView.frameElement;
  }
  return anchor;
}
function overlayDocumentFor(element) {
  return overlayAnchorFor(element).ownerDocument;
}
function readerRectInDocument(rect, source, destination) {
  let result = rect;
  let current = source;
  while (current !== destination) {
    const frame = current.defaultView?.frameElement;
    if (!frame) break;
    const bounds = frame.getBoundingClientRect();
    const scaleX = frame.offsetWidth ? bounds.width / frame.offsetWidth : 1;
    const scaleY = frame.offsetHeight ? bounds.height / frame.offsetHeight : 1;
    const left = bounds.left + (frame.clientLeft + result.left) * scaleX;
    const top = bounds.top + (frame.clientTop + result.top) * scaleY;
    const width = result.width * scaleX, height = result.height * scaleY;
    result = { left, top, width, height, right: left + width, bottom: top + height };
    current = frame.ownerDocument;
  }
  return result;
}

// src/ui/reading/selection-position.ts
function positionSelectionPill(anchor, pill, viewport, offset) {
  const clamp = (value, extent, size) => Math.max(6, Math.min(value, extent - size - 6));
  return {
    left: clamp(anchor.left + offset.x, viewport.width, pill.width),
    top: clamp(anchor.bottom + 6 + offset.y, viewport.height, pill.height)
  };
}
function positionBrowserSelectionPill(rect, pill, viewport, offset) {
  const left = rect.left + (rect.width - pill.width) / 2;
  const bottom = offset.y === 0 && rect.bottom + 6 + pill.height > viewport.height - 6 ? rect.top - pill.height - 12 : rect.bottom;
  return positionSelectionPill({ left, bottom }, pill, viewport, offset);
}

// src/ui/reading/hover-card.ts
var HoverCard = class {
  current = null;
  anchor;
  version = 0;
  get element() {
    return this.current;
  }
  remove() {
    this.version++;
    this.anchor?.classList.remove("mousa-active");
    this.anchor = void 0;
    this.current?.remove();
    this.current = null;
  }
  begin(target2, selection, anchor) {
    this.remove();
    const version = this.version;
    return (model, events) => {
      if (!target2.isConnected || version !== this.version || this.current)
        return;
      const doc = overlayDocumentFor(target2), win = doc.defaultView || window;
      const card = doc.createElement("div");
      card.className = "mousa-hover-card";
      card.dataset.mousaKey = target2.dataset.mousaKey || "";
      const line = (kind, text2) => {
        const el = doc.createElement("div");
        el.className = `mousa-hover-${kind}`;
        el.textContent = text2;
        card.append(el);
      };
      if (model.hint) line("meta", model.hint);
      if (model.toolbar) {
        const tools = doc.createElement("div");
        tools.className = "mousa-tools";
        tools.setAttribute("role", "toolbar");
        tools.setAttribute("aria-label", model.toolbar.label);
        for (const { action, label } of model.toolbar.items) {
          const button = doc.createElement("button");
          button.type = "button";
          button.textContent = label;
          button.onmousedown = (e) => e.preventDefault();
          button.onclick = (e) => {
            e.stopPropagation();
            events.run(action);
          };
          tools.append(button);
        }
        card.append(tools);
      }
      for (const item of model.lines) line(item.kind, item.text);
      if (model.lines.length) {
        card.classList.add("has-entry");
        if (!model.toolbar) card.onclick = () => events.run("open");
      }
      this.current = card;
      if (!selection) {
        this.anchor = target2;
        target2.classList.add("mousa-active");
      }
      doc.body.append(card);
      card.onmouseenter = events.enter;
      card.onmouseleave = events.leave;
      const rect = readerRectInDocument(
        anchor || target2.getBoundingClientRect(),
        target2.ownerDocument,
        doc
      );
      const position = positionBrowserSelectionPill(
        rect,
        card.getBoundingClientRect(),
        { width: win.innerWidth, height: win.innerHeight },
        { x: 0, y: 0 }
      );
      card.style.left = `${position.left}px`;
      card.style.top = `${position.top}px`;
    };
  }
};

// src/presentation/models/hover-card.ts
function presentHover(input) {
  const { mode, entry } = input;
  const result = { lines: [] };
  if (mode !== "passive") {
    const items = [];
    result.toolbar = {
      label: mode === "sentence" ? "\u4F8B\u53E5\u64CD\u4F5C" : "\u8BCD\u6C47\u64CD\u4F5C",
      items
    };
    if (mode === "sentence")
      items.push(
        { action: "extract", label: "\u6458\u5F55\u4F8B\u53E5" },
        { action: "related", label: "\u67E5\u770B\u5173\u8054\u4F8B\u53E5" }
      );
    else {
      if (entry)
        items.push(
          { action: "open", label: "\u6253\u5F00\u8BCD\u6761" },
          {
            action: "edit",
            label: entry.evidence.length && entry.labels.length > 1 ? "\u8BCD\u5F62\u6D88\u6B67\u4E0E\u4E49\u9879" : "\u7F16\u8F91\u8BCD\u6761"
          }
        );
      else {
        const names = [...new Set(input.candidates)];
        if (names.length > 1)
          result.hint = "\u5019\u9009\uFF1A" + names.join(" / ") + " \xB7 \u6216\u65B0\u5EFA\u8BCD\u6761";
        items.push({
          action: "word",
          label: names.length > 1 ? "\u9009\u62E9\u8BCD\u6761" : "\u65B0\u5EFA\u6216\u5173\u8054\u8BCD\u6761"
        });
      }
      if (input.canManage) items.push({ action: "manage", label: "\u7BA1\u7406\u5173\u8054" });
    }
  }
  if (!entry) return result;
  const { form, lemma, senses: senses2, labels, chosen, evidence } = entry;
  const line = (kind, text2) => result.lines.push({ kind, text: text2 });
  line("form", form && form !== lemma ? `${form} \u2192 ${lemma}` : lemma);
  const sense = senses2.find((s) => s.id === (entry.bound || "01"));
  const info = [
    ...entry.attributes,
    ...new Set(entry.parents),
    sense ? `\u4E49\u9879 ${sense.id}` : ""
  ].filter(Boolean).join(" \xB7 ");
  if (info) line("meta", info);
  const { zh, en } = sense ?? { zh: "", en: "" };
  if (zh || !en) line("gloss", zh || "\uFF08\u5C1A\u672A\u586B\u5199\u91CA\u4E49\uFF09");
  if (en) line("meta", en);
  if (entry.explanation) line("meta", "\u4F7F\u7528\u8BF4\u660E\uFF1A" + entry.explanation);
  const confirmed = chosen && labels.includes(chosen) ? chosen : void 0;
  const shown = confirmed ? [confirmed] : labels;
  if (shown.length)
    line("analysis", (shown.length > 1 ? "\u5019\u9009\uFF1A" : "") + shown.join(" / "));
  const relevant = evidence.filter(
    (h) => !h.candidateOnly && (!confirmed || h.label === confirmed)
  );
  const paths = relevant.flatMap((h) => h.variants);
  if (paths.length && paths.every((v) => v.enclitic))
    line(
      "meta",
      "\u540E\u9644\u8BCD \xB7 Enclitic" + (paths.every((v) => v.steps.includes("\u540E\u9644\u5931\u91CD\u97F3")) ? " \xB7 \u5931\u91CD\u97F3" : "")
    );
  if (relevant.length && relevant.every((h) => h.host))
    line("meta", "\u9644\u52A0\u9510\u97F3 \xB7 \u540E\u63A5 " + relevant[0].host);
  return result;
}

// src/ui/reading/reader-hover.ts
var ReaderHover = class {
  constructor(host, clock = window) {
    this.host = host;
    this.clock = clock;
  }
  host;
  clock;
  showing = null;
  hiding = null;
  target = null;
  surfaceTarget = null;
  // 指针停留达到延迟后才显示；快速扫过词形时不弹卡片。
  enter(target2, delay) {
    this.keepOpen();
    if (this.target === target2) return;
    if (this.host._popover) this.host.removePopover();
    this.cancelOpen();
    this.target = target2;
    const open = () => {
      this.showing = null;
      if (this.target === target2 && target2.isConnected)
        void this.host.showPopover(target2).catch((error) => console.error("Mo\xFBsa\uFF1A\u60AC\u6D6E\u5361\u7247\u8BFB\u53D6\u5931\u8D25", error));
    };
    if (delay) {
      const clock = overlayDocumentFor(target2).defaultView || this.clock;
      this.showing = { clock, id: clock.setTimeout(open, delay) };
    } else open();
  }
  // 鼠标离开目标后延迟关闭，给用户移动到卡片上的时间。
  leave(target2) {
    if (this.target === target2) {
      this.cancelOpen();
      if (!this.host._popover) this.host.removePopover();
    }
    if (this.host._popover?.dataset.mousaKey === target2.dataset.mousaKey)
      this.scheduleHide();
  }
  // 更新卡片表面目标，避免同一目标重复触发进入/离开处理。
  move(target2, insidePopover) {
    if (target2 === this.surfaceTarget) return false;
    if (this.surfaceTarget) {
      this.cancelOpen();
      if (!insidePopover) this.scheduleHide();
    }
    this.surfaceTarget = target2;
    return true;
  }
  keepOpen() {
    if (this.hiding) this.hiding.clock.clearTimeout(this.hiding.id);
    this.hiding = null;
  }
  scheduleHide() {
    this.keepOpen();
    const clock = this.host._popover?.ownerDocument.defaultView || this.clock;
    this.hiding = {
      clock,
      id: clock.setTimeout(() => {
        this.hiding = null;
        const popover = this.host._popover;
        if (popover?.dataset.mousaResizing !== "1" && popover?.dataset.mousaEditing !== "1")
          this.host.removePopover();
      }, 220)
    };
  }
  cancelOpen() {
    if (this.showing) this.showing.clock.clearTimeout(this.showing.id);
    this.showing = null;
    this.target = null;
  }
  dispose() {
    this.cancelOpen();
    this.keepOpen();
    this.surfaceTarget = null;
  }
};

// src/main.ts
var import_obsidian8 = require("obsidian");
var lex = "02 Lexicon/";
var texts = "01 Reading/";
var examples = "07 Corpus/Sentences/";
var courses = "01 Reading/Athenaze/";
var grammar = "04 Grammar/";
var day = () => {
  const t = /* @__PURE__ */ new Date();
  return new Date(t.valueOf() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
var uid = () => crypto.randomUUID().slice(0, 12);
var safe = (s) => {
  s = norm(s);
  if (!s || /[\\/:*?"<>|#^[\]\r\n]/.test(s) || s.endsWith("."))
    throw Error("\u8BF7\u4F7F\u7528\u4E0D\u542B\u8DEF\u5F84\u3001\u6362\u884C\u548C\u7279\u6B8A\u7B26\u53F7\u7684\u540D\u79F0");
  return s;
};
var Mousa = class extends import_obsidian8.Plugin {
  // 阅读模式中只添加临时 DOM 装饰，不写回课文 Markdown。
  hoverCard = new HoverCard();
  get _popover() {
    return this.hoverCard.element;
  }
  hover;
  // 两种视图只负责采集位置；以下操作不依赖活动标签页、全局光标或当前 DOM 选区。
  blocks = /* @__PURE__ */ new WeakMap();
  intents = /* @__PURE__ */ new WeakMap();
  readingDB;
  refreshEditor;
  sections = /* @__PURE__ */ new Set();
  dataVersion = 0;
  closeTools = () => {
    this.hover.dispose();
    this.removePopover();
  };
  async loadReading() {
    const version = ++this.dataVersion;
    const db = await this.relations();
    if (this.readingStopped || version !== this.dataVersion) return;
    this.closeTools();
    this.readingDB = db;
    for (const draw of this.sections) draw(db);
    this.refreshEditor?.();
  }
  enterWord(node, pick, editor) {
    if (node.ownerDocument.getSelection()?.isCollapsed === false) return;
    if (pick.first.id) this.intents.set(node, { pick, editor });
    this.hover.enter(node, 360);
  }
  selectTools(node, pick, rect, editor) {
    this.closeTools();
    if (pick.first.id === pick.last.id && pick.last.at <= pick.first.at) return;
    const word = selectedWord(pick);
    if (!word && pick.first.id === pick.last.id && tokens(pick.first.line.slice(pick.first.at, pick.last.at)).length < 2)
      return;
    const hit = word && this.readingDB?.index.resolveWord(word, pick.first.id);
    if (word?.target && !this.readingDB?.index.entries.some(
      (e) => key(e.name) === target(word.target)
    ))
      return;
    const intent = { pick, editor };
    void this.showPopover(node, intent, rect, word, hit).catch(problem);
  }
  async intentContext(intent) {
    const { pick, editor } = intent, f = this.file(pick.source);
    if (!f.path.startsWith(texts)) throw Error("\u8BF7\u5728\u8BFE\u6587\u4E2D\u9009\u62E9");
    const ed = editor?.editor;
    if (editor && (!ed || editor.file !== f)) throw Error("\u539F\u6587\u5DF2\u5207\u6362\uFF0C\u8BF7\u91CD\u9009");
    const raw = ed ? ed.getValue() : await this.v().read(f);
    const located = locate(raw, pick);
    const check = async () => {
      if (this.readingStopped || f.path !== pick.source || this.v().getAbstractFileByPath(f.path) !== f)
        throw Error("\u539F\u6587\u5DF2\u5173\u95ED\u6216\u6539\u540D\uFF0C\u8BF7\u91CD\u9009");
      if (ed && (editor?.file !== f || ed.getValue() !== raw))
        throw Error("\u8BFE\u6587\u5DF2\u6539\u53D8\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
      if (!ed) {
        const dirty = this.hasPendingEdits(f, raw);
        if (dirty || await this.v().read(f) !== raw)
          throw Error("\u8BFE\u6587\u5DF2\u6539\u53D8\uFF0C\u8BF7\u4FDD\u5B58\u540E\u91CD\u65B0\u9009\u62E9");
      }
    };
    await check();
    return { ...located, raw, f, unit: `[[${f.basename}]]`, check };
  }
  async runTool(intent, action) {
    const context2 = await this.intentContext(intent);
    if (action === "extract") return this.extractAt(context2);
    if (action === "related") return this.relatedAt(context2);
    return this.wordAt(context2);
  }
  // 关联管理以单个词次为边界。即使同一句中重复出现相同词形，也不批量操作。
  async manageWord(intent) {
    const ctx = await this.intentContext(intent);
    const w = selectedWord(intent.pick);
    if (!ctx.row || !w) throw Error("\u8BF7\u91CD\u65B0\u9009\u62E9\u4E00\u4E2A\u8BCD");
    const id2 = ctx.row.id;
    const match = sameOccurrence(id2, w);
    const index = await this.index();
    const manual = index.entries.filter((e) => e.occurrences.some(match));
    const current = target(w.target) || index.resolveWord(w, id2)?.entry.name;
    const b = new Box(this.app, `\u7BA1\u7406\u5173\u8054 \xB7 ${w.form} \xB7 \u7B2C ${w.ordinal} \u8BCD`);
    b.note(strip(ctx.row.line));
    b.note(current ? `\u5F53\u524D\u8BCD\u6761\uFF1A${current}` : "\u5F53\u524D\u6CA1\u6709\u552F\u4E00\u5339\u914D\u7684\u8BCD\u6761");
    const patch = async (file, snapshot, rec) => {
      await ctx.check();
      if (this.hasPendingEdits(file, snapshot) || this.v().getAbstractFileByPath(file.path) !== file)
        throw Error("\u7B14\u8BB0\u5DF2\u53D8\u66F4\uFF0C\u8BF7\u4FDD\u5B58\u540E\u91CD\u65B0\u9009\u62E9");
      await this.v().process(file, (now) => {
        if (now !== snapshot) throw Error("\u7B14\u8BB0\u5DF2\u53D8\u66F4\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
        return now.slice(0, rec.from) + now.slice(rec.to);
      });
    };
    const remove = (title, detail, file, snapshot, rec) => {
      b.button(title, async () => {
        const confirm = new Box(this.app, title);
        confirm.note(`${w.form} \xB7 ${rec.label || "\u4EC5\u6307\u5B9A\u8BCD\u6761"}
${detail}`);
        confirm.button("\u53D6\u6D88", async () => {
        });
        confirm.button("\u786E\u8BA4" + title, async () => {
          await patch(file, snapshot, rec);
          new import_obsidian8.Notice(`\u5DF2${title}\uFF0C\u8BCD\u6761\u548C\u8BCD\u5F62\u8868\u672A\u6539\u52A8`);
        });
        confirm.open();
      });
    };
    b.contentEl.createEl("h4", { text: "\u672C\u6B21\u4EBA\u5DE5\u5173\u8054" });
    if (w.target)
      b.note(
        "\u539F\u6587\u542B\u663E\u5F0F\u53CC\u94FE\uFF0C\u53D6\u6D88\u4EBA\u5DE5\u5173\u8054\u4E0D\u4F1A\u5220\u9664\u53CC\u94FE\u3002\u8BF7\u5728\u539F\u6587\u4FEE\u6539\u94FE\u63A5\u76EE\u6807\u3002"
      );
    if (!manual.length) b.note("\u6CA1\u6709\u4EBA\u5DE5\u6307\u5B9A\uFF0C\u6309\u539F\u6587\u94FE\u63A5\u6216\u8BCD\u5F62\u8868\u5339\u914D\u3002");
    for (const entry of manual) {
      const file = this.file(lex + entry.name + ".md");
      const raw = await this.v().read(file);
      for (const rec of records(raw).filter(match)) {
        const label = rec.label ? entry.structured.labels.get(rec.label) ?? "\u5DF2\u5931\u6548\u683C\u4F4D" : rec.label;
        b.note(
          `${entry.name} \xB7 ${label || "\u4EC5\u6307\u5B9A\u8BCD\u6761"}${rec.sense ? " \xB7 \u4E49\u9879 " + rec.sense : ""}`
        );
        remove(
          "\u53D6\u6D88\u672C\u6B21\u4EBA\u5DE5\u5173\u8054",
          `\u79FB\u9664\u5BF9 ${entry.name} \u7684\u672C\u6B21\u6307\u5B9A\uFF0C\u6062\u590D\u81EA\u52A8\u5339\u914D\u3002\u4E0D\u4F1A\u5220\u9664\u5B66\u4E60\u8BB0\u5F55\uFF0C\u4ECD\u53EF\u80FD\u9AD8\u4EAE\u3002`,
          file,
          raw,
          { ...rec, label }
        );
      }
    }
    b.button("\u4FEE\u6539\u5206\u6790\u6216\u8865\u5145\u5F62\u6001", async () => {
      await ctx.check();
      await this.wordAt(ctx);
    });
    b.contentEl.createEl("h4", { text: "\u672C\u6B21\u5B66\u4E60\u8BB0\u5F55" });
    let structuredEvents = 0;
    for (const entry of index.entries) {
      const data = entry.structured;
      for (const { origin, from, to } of originRecords(data.raw)) {
        const [kind, ref, unit, block, ordinal] = origin;
        if (block !== id2 || ordinal !== w.ordinal || key(unit) !== key(ctx.f.basename))
          continue;
        const label = kind === "sense" ? "\u4E49\u9879 " + ref : data.labels.get(ref) ?? "\u5DF2\u5931\u6548\u683C\u4F4D";
        b.note(`${entry.name} \xB7 ${label}`);
        remove(
          "\u64A4\u9500\u8FD9\u6761\u9996\u89C1",
          "\u4EC5\u79FB\u9664\u8FD9\u6761\u9996\u89C1\uFF0C\u4E0D\u5220\u9664\u5F62\u6001\u77E5\u8BC6\u6216\u4EBA\u5DE5\u5173\u8054\u3002",
          this.file(lex + entry.name + ".md"),
          data.raw,
          { from, to, label }
        );
        structuredEvents++;
      }
    }
    if (!structuredEvents)
      b.note("\u8FD9\u6B21\u51FA\u73B0\u6CA1\u6709\u5B66\u4E60\u8BB0\u5F55\u3002\u5176\u4ED6\u4F4D\u7F6E\u7684\u8BB0\u5F55\u4E0D\u4F1A\u5728\u8FD9\u91CC\u663E\u793A\u3002");
    await ctx.check();
    b.open();
  }
  async showPopover(target2, selection, anchor, selected, hit) {
    const display = this.hoverCard.begin(target2, !!selection, anchor);
    const intent = selection || this.intents.get(target2);
    const sentence = !!selection && !selected;
    const path = selection ? selected?.target ? `${lex}${target(selected.target)}.md` : hit ? `${lex}${hit.entry.name}.md` : "" : target2.dataset.mousaFile;
    const form = selected?.form || target2.dataset.mousaForm;
    const activeWord = selected || intent && selectedWord(intent.pick);
    const matches = (activeWord && intent ? this.readingDB?.index.matches(activeWord, intent.pick.first.id) : this.readingDB?.index.get(form || "")) || [];
    const file = path && this.v().getAbstractFileByPath(path);
    if (!(file instanceof import_obsidian8.TFile) && !intent) return;
    const anchorLink = selected?.target?.includes("#") ? selected.target.slice(selected.target.indexOf("#")) : target2.dataset.mousaAnchor || "";
    const openEntry = (file2) => anchorLink ? this.app.workspace.openLinkText(
      file2.path + anchorLink,
      intent?.pick.source || "",
      "tab"
    ) : this.openFile(file2);
    const canManage = !!(intent && !sentence && activeWord && (file instanceof import_obsidian8.TFile || this.readingDB?.index.entries.some(
      (e) => e.occurrences.some(sameOccurrence(intent.pick.first.id, activeWord))
    )));
    let detail;
    if (file instanceof import_obsidian8.TFile) {
      const raw = await this.v().cachedRead(file), data = meta(raw);
      const entry = { name: file.basename, raw, meta: data };
      const cached = hit?.entry.name === file.basename ? hit.entry : this.readingDB?.index.entries.find((e) => e.name === file.basename);
      const fallback = !cached || cached.structured.raw !== raw ? readingIndex([entry]) : void 0;
      const indexed = fallback ? fallback.entries[0] : cached;
      if (!indexed) return;
      const structured = indexed.structured;
      const lemma = structured.lexeme.lemma;
      const bound = anchorLink.match(/^#\^sense-(\d+)$/)?.[1] || (intent && activeWord ? records(raw).find(sameOccurrence(intent.pick.first.id, activeWord))?.sense : "");
      const list2 = senses(raw);
      const edgeFile = this.v().getAbstractFileByPath(relations);
      const parentNames = edgeFile instanceof import_obsidian8.TFile ? parents(await this.v().cachedRead(edgeFile), file.basename).map(
        (e) => e.to
      ) : [];
      const evidence = (fallback?.get(form || "") ?? matches).filter(
        (h) => h.entry.name === file.basename
      );
      const boundRef = intent && activeWord ? indexed.occurrences.find(
        sameOccurrence(intent.pick.first.id, activeWord)
      )?.label : void 0;
      const labels = evidence.map((h) => h.label);
      detail = {
        form,
        lemma,
        bound,
        labels,
        evidence,
        parents: parentNames,
        senses: list2,
        attributes: [indexed.pos, structured.gender, structured.declension],
        explanation: [
          ...new Set(
            evidence.filter((h) => !boundRef || h.ref === boundRef).map((h) => structured.facts.get(h.ref)?.cell.note).filter((note) => note && !labels.includes(note))
          )
        ].join("\uFF1B"),
        chosen: selection ? hit?.label : target2.dataset.mousaAnalysis
      };
    }
    if (this.readingStopped) return;
    const model = presentHover({
      mode: !intent ? "passive" : sentence ? "sentence" : "word",
      candidates: matches.map((h) => h.entry.name),
      canManage,
      entry: detail
    });
    display(model, {
      enter: () => this.hover.keepOpen(),
      leave: () => this.hover.scheduleHide(),
      run: (action) => {
        if (intent) this.closeTools();
        if (action === "open") {
          if (file instanceof import_obsidian8.TFile) void openEntry(file).catch(problem);
        } else if (intent) {
          const task = action === "manage" ? this.manageWord(intent) : this.runTool(intent, action);
          void task.catch(problem);
        }
      }
    });
  }
  removePopover() {
    this.hoverCard.remove();
  }
  bindWord(node, pick) {
    node.addEventListener("mouseenter", (e) => {
      if (!e.buttons) this.enterWord(node, pick);
    });
    node.addEventListener("mouseleave", () => this.hover.leave(node));
    const file = node.dataset.mousaFile;
    if (!file) return;
    node.tabIndex = 0;
    node.setAttribute("role", "link");
    const open = (e) => {
      if (node.ownerDocument.getSelection()?.isCollapsed === false) return;
      e.preventDefault();
      this.closeTools();
      void this.app.workspace.openLinkText(
        file + (node.dataset.mousaAnchor || ""),
        pick.source,
        e.ctrlKey || e.metaKey || e.type === "auxclick" ? "tab" : false
      ).catch(problem);
    };
    node.addEventListener("click", open);
    node.addEventListener("auxclick", (e) => {
      if (e.button === 1) open(e);
    });
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter") open(e);
    });
  }
  // 每个渲染片段独立回收；插件热关闭时也要归还 Obsidian 原来的链接节点。
  readingStopped = false;
  readingCleanups = /* @__PURE__ */ new Set();
  // 课文、例句和双链共用渲染器。只有有稳定句块的课文才注册可写选区。
  renderReading(el, index, source = "", row, db) {
    const clean = renderBlock(
      el,
      index,
      source,
      {
        bind: (node, pick) => this.bindWord(node, pick),
        link: (target2) => {
          const f = this.app.metadataCache?.getFirstLinkpathDest(
            target2,
            source
          );
          return f?.path.startsWith(lex) ? f.path : void 0;
        }
      },
      row,
      db
    );
    if (row && el.dataset.mousaBlock === row.id)
      this.blocks.set(el, {
        source,
        row,
        positions: projection(row.line).positions
      });
    return () => {
      this.blocks.delete(el);
      clean();
    };
  }
  v() {
    return this.app.vault;
  }
  file(path) {
    const f = this.v().getAbstractFileByPath((0, import_obsidian8.normalizePath)(path));
    if (!(f instanceof import_obsidian8.TFile)) throw Error("\u672A\u627E\u5230 " + path);
    return f;
  }
  files(prefix) {
    return this.v().getMarkdownFiles().filter((f) => f.path.startsWith(prefix));
  }
  async index() {
    return readingIndex(await this.documents(lex));
  }
  async documents(dir) {
    return Promise.all(
      this.files(dir).map(async (f) => {
        const raw = await this.v().cachedRead(f);
        try {
          return { name: f.basename, raw, meta: meta(raw) };
        } catch (error) {
          if (dir !== lex) throw error;
          return { name: f.basename, raw, meta: {}, error: String(error) };
        }
      })
    );
  }
  async openFile(f) {
    await this.app.workspace.getLeaf("tab").openFile(f);
  }
  // 所有查询和汇总共用按需构建的关系索引。只访问学习目录，不读取日记或其他仓库。
  async relations() {
    return new Relations(
      await this.documents(examples),
      await this.documents(lex),
      await this.documents(grammar)
    );
  }
  // 阅读模式的后台编辑器可能为空，也可能还是切换前的旧文本，不能用它判断是否有未保存的输入。
  // 遍历所有分栏，只要有一个源码或实时预览编辑器正在改同一文件，就让保存事件接手下一次刷新。
  // CodeMirror 以 LF 返回文本，Windows 文件可能是 CRLF；只在比较时统一换行，不改写原文。
  hasPendingEdits(file, snapshot) {
    return this.app.workspace.getLeavesOfType?.("markdown").some(({ view }) => {
      if (!(view instanceof import_obsidian8.MarkdownView) || view.file !== file || view.getMode() !== "source")
        return false;
      const buffer = view.editor.getValue();
      return buffer !== snapshot && buffer.replace(/\r\n/g, "\n") !== snapshot.replace(/\r\n/g, "\n");
    }) ?? false;
  }
  timer;
  running = false;
  again = false;
  schedule() {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.refresh().catch(problem), 300);
  }
  async paradigm(v) {
    const f = v.file;
    await v.save();
    const info = meta(await this.v().read(f));
    const stem = f.path.startsWith(stems);
    if (!stem && !(f.path.startsWith(lex) && info.tags?.includes("\u52A8\u8BCD")))
      throw Error("\u8BF7\u6253\u5F00\u52A8\u8BCD\u6216\u52A8\u8BCD\u8BCD\u5E72");
    if (stem && !systems.includes(info.\u5F62\u6001\u7CFB\u7EDF))
      throw Error("\u8BF7\u5148\u5728\u8BCD\u5E72\u7684\u300C\u5F62\u6001\u7CFB\u7EDF\u300D\u586B\u5199\u73B0\u5728\u7CFB\u7EDF\u7B49\u52A8\u8BCD\u7CFB\u7EDF");
    const file = this.file(relations), old = await this.v().read(file), b = new Box(this.app, "\u53D8\u4F4D\u8303\u5F0F \xB7 " + f.basename);
    const sys = b.select("\u5F62\u6001\u7CFB\u7EDF", stem ? [info.\u5F62\u6001\u7CFB\u7EDF] : systems), opt = b.select("\u76F4\u63A5\u6307\u5B9A", []);
    const all = [];
    for (const p of this.files(paradigms))
      all.push({
        name: p.basename,
        system: meta(await this.v().read(p)).\u5F62\u6001\u7CFB\u7EDF
      });
    const fill = () => {
      opt.empty();
      opt.createEl("option", {
        text: stem ? "\u672A\u6307\u5B9A" : "\u7EE7\u627F\u540C\u7CFB\u7EDF\u8BCD\u5E72\uFF08\u65E0\u5219\u7559\u7A7A\uFF09",
        value: ""
      });
      for (const p of all)
        if (!p.system || p.system === sys.value)
          opt.createEl("option", { text: p.name, value: p.name });
      opt.value = rows(old).find(
        (r) => r.from === norm(f.basename) && r.type === "follows_paradigm" && r.system === sys.value
      )?.to || "";
    };
    sys.onchange = fill;
    fill();
    b.note("\u76F4\u63A5\u6307\u5B9A\u4F18\u5148\u3002\u4E0D\u4F1A\u586B\u5145\u53D8\u4F4D\u8868\uFF0C\u4E5F\u4E0D\u4F1A\u5C06\u8303\u5F0F\u4E2D\u7684\u5F62\u5F0F\u5F53\u4F5C\u5DF2\u5B66\u3002");
    b.button("\u4FDD\u5B58\u8303\u5F0F\u5173\u7CFB", async () => {
      await new GraphStore(this.app).update(
        old,
        setEdge(old, norm(f.basename), sys.value, opt.value)
      );
    });
    b.open();
  }
  // 重命名由 Obsidian 先更新普通双链；延迟到同一轮汇总前，再按稳定块编号检查遗留旧地址。
  rebuildPending = false;
  reportPending = false;
  async repairSources(report) {
    const vault = this.v();
    const files = vault.getMarkdownFiles();
    const index = new SourceIndex(files.map((f) => f.path));
    const readings = this.files(texts).map((file) => ({
      file,
      path: file.path
    }));
    for (const { file, path } of readings)
      index.add(path, await vault.cachedRead(file));
    let changed = 0;
    const skipped2 = [];
    for (const file of [...this.files(lex), ...this.files(examples)]) {
      const raw = await vault.cachedRead(file);
      const structured = hasStructuredMarkers(raw);
      if (file.path.startsWith(lex) && !structured) continue;
      if (structured) {
        if (!raw.includes("<!-- mousa:first ") && !raw.includes("\u9996\u89C1\u4F8B\u53E5:"))
          continue;
        try {
          indexEntry(file, raw);
        } catch {
          skipped2.push(file.basename);
          continue;
        }
      }
      const updated = index.repair(raw, file.path.startsWith(examples), false);
      if (updated === raw) continue;
      if (updated === null || this.hasPendingEdits(file, raw)) {
        skipped2.push(file.basename);
        continue;
      }
      if (this.readingStopped || readings.some((r) => r.path !== r.file.path))
        return;
      await vault.process(file, (current) => {
        if (current !== raw) {
          skipped2.push(file.basename);
          return current;
        }
        changed++;
        return updated;
      });
    }
    if (this.hover && !this.readingStopped) await this.loadReading();
    if (report || changed || skipped2.length)
      new import_obsidian8.Notice(
        `Mo\xFBsa \xB7 \u5DF2\u4FEE\u590D ${changed} \u7BC7\u6765\u6E90` + (skipped2.length ? `\uFF0C\u8DF3\u8FC7 ${skipped2.length} \u7BC7\uFF08\u6765\u6E90\u4E0D\u552F\u4E00\u3001\u7F3A\u5931\u6216\u6B63\u5728\u7F16\u8F91\uFF09\uFF1A${skipped2.slice(0, 4).join("\u3001")}` : "")
      );
  }
  async refresh() {
    if (this.running) {
      this.again = true;
      return;
    }
    this.running = true;
    try {
      if (this.rebuildPending) {
        const report = this.reportPending;
        this.rebuildPending = this.reportPending = false;
        await this.repairSources(report);
      }
      const db = await this.relations();
      if (db.index.issues.length)
        throw Error(
          "\u8BCD\u5178\u7D22\u5F15\u4E0D\u5B8C\u6574\uFF0C\u5DF2\u6682\u505C\u5199\u5165\u6C47\u603B\uFF1A" + db.index.issues.join("\uFF1B")
        );
      for (const f of this.files(texts)) {
        const raw = await this.v().cachedRead(f);
        if (!raw.includes(start)) continue;
        const updated = summarize(f.basename, raw, db);
        if (updated === raw) continue;
        const dirty = this.hasPendingEdits(f, raw);
        if (!dirty)
          await this.v().process(
            f,
            (current) => current === raw ? updated : current
          );
      }
    } finally {
      this.running = false;
      if (this.again) {
        this.again = false;
        this.schedule();
      }
    }
  }
  async related(v) {
    return this.relatedAt(this.context(v));
  }
  async relatedAt({ row, raw, f, a, z }) {
    const ranges = a === z ? row ? [{ id: row.id, from: 0, to: Infinity }] : [] : excerpt(raw, a, z);
    if (!ranges.length) throw Error("\u8BF7\u5C06\u5149\u6807\u653E\u56DE\u539F\u53E5\u6216\u9009\u62E9\u6B63\u6587\u7247\u6BB5");
    const matches = (await this.relations()).find(f.basename, ranges);
    if (!matches.length) {
      new import_obsidian8.Notice("\u6CA1\u6709\u8986\u76D6\u6B64\u5904\u7684\u4F8B\u53E5");
      return;
    }
    if (matches.length === 1)
      return this.openFile(this.file(examples + matches[0].name + ".md"));
    const b = new Box(this.app, "\u5173\u8054\u4F8B\u53E5 \xB7 " + matches.length);
    for (const m of matches)
      b.button(
        m.name,
        () => this.openFile(this.file(examples + m.name + ".md"))
      );
    b.open();
  }
  async onload() {
    registerNoteMenu(this);
    const captureNotePosition = await registerLinkedNotes(this);
    registerMorphology(
      this,
      lex,
      (file, raw) => this.hasPendingEdits(file, raw),
      (file, raw, updated, name) => this.saveHeadword(file, raw, updated, name)
    );
    this.readingStopped = false;
    this.addCommand({
      id: "preview-markers",
      name: "\u9884\u89C8\u8BCD\u6027\u8367\u5149\u7B14",
      callback: () => {
        const box = new Box(this.app, "\u8BCD\u6027\u8367\u5149\u7B14");
        box.note(
          "\u5728 Style Settings \u2192 Mo\xFBsa \xB7 \u8BCD\u6027\u8367\u5149\u7B14 \u4E2D\u8C03\u6574\u3002\u4E0B\u65B9\u6A21\u62DF\u672C\u8BFE\u751F\u8BCD\uFF0C\u60AC\u505C\u53EF\u67E5\u770B\u52A0\u6DF1\u6548\u679C\u3002"
        );
        const grid = box.contentEl.createEl("div");
        grid.addClass("mousa-marker-grid");
        for (const [label, { id: id2, sample }] of Object.entries(markers)) {
          const row = grid.createEl("div", { text: label + "\u3000" });
          const word = row.createEl("span", { text: sample });
          word.classList.add("mousa-form-highlight", "mousa-new");
          word.dataset.mousaPos = id2;
        }
        box.open();
      }
    });
    this.hover = new ReaderHover(this);
    this.register(() => window.clearTimeout(this.timer));
    this.register(() => {
      this.readingStopped = true;
      this.hover?.dispose();
      this.removePopover();
      for (const restore of this.readingCleanups) restore();
      this.readingCleanups.clear();
    });
    let repaint;
    this.register(() => window.clearTimeout(repaint));
    mountCoverage(this, texts);
    const watch = (f, prev = "") => {
      if ([lex, examples, texts].some(
        (d) => f.path.startsWith(d) || prev.startsWith(d)
      )) {
        window.clearTimeout(repaint);
        repaint = window.setTimeout(
          () => this.loadReading().catch(problem),
          160
        );
      }
      if ([texts, lex, grammar, examples].some(
        (d) => f.path.startsWith(d) || prev.startsWith(d)
      ))
        this.schedule();
    };
    for (const event of ["modify", "delete", "create"])
      this.registerEvent(this.v().on(event, (file) => watch(file)));
    this.registerEvent(
      this.v().on("rename", (file, prev) => {
        if ([prev, file.path].some((path) => path.startsWith(texts)))
          this.rebuildPending = true;
        watch(file, prev);
      })
    );
    this.registerEvent(
      this.v().on("create", (file) => {
        if (file.path.startsWith(texts)) this.rebuildPending = true;
      })
    );
    const bridge = editorBridge({
      db: () => this.readingDB,
      hover: (el, pick, info) => this.enterWord(el, pick, info),
      leave: (el) => this.hover.leave(el),
      selection: (el, pick, rect, info) => this.selectTools(el, pick, rect, info),
      close: this.closeTools,
      jump: (file, source) => {
        this.closeTools();
        void this.app.workspace.openLinkText(file, source, "tab").catch(problem);
      }
    });
    this.refreshEditor = bridge.refresh;
    this.registerEditorExtension(bridge.extension);
    const listen = (doc) => {
      if (captureNotePosition) this.registerDomEvent(doc, "contextmenu", captureNotePosition, true);
      this.registerDomEvent(doc, "keydown", (e) => {
        if (e.key === "Escape") this.closeTools();
      });
      this.registerDomEvent(
        doc,
        "mousedown",
        (e) => {
          if (!this._popover?.contains(e.target))
            this.closeTools();
        },
        true
      );
      this.registerDomEvent(
        doc,
        "scroll",
        (e) => {
          if (!this._popover?.contains(e.target))
            this.closeTools();
        },
        true
      );
      this.registerDomEvent(doc, "mouseup", (e) => {
        if (e.button !== 0 || this._popover?.contains(e.target))
          return;
        const selection = doc.getSelection();
        if (!selection || selection.isCollapsed || selection.rangeCount !== 1)
          return;
        const range = selection.getRangeAt(0), pick = selectionFromDOM(range, this.blocks);
        if (!pick) return;
        const rects = Array.from(range.getClientRects()).filter(
          (r) => r.width > 0
        );
        const rect = rects.at(-1) || range.getBoundingClientRect();
        this.selectTools(doc.body, pick, rect);
      });
    };
    listen(document);
    this.registerEvent(
      this.app.workspace.on("window-open", (_, win) => listen(win.document))
    );
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", this.closeTools)
    );
    this.registerMarkdownPostProcessor((el, context2) => {
      const source = context2.sourcePath;
      if (source.startsWith(lex)) return markDual(el);
      if (!source.startsWith(texts) && !source.startsWith(examples)) return;
      const child = new import_obsidian8.MarkdownRenderChild(el);
      let restore;
      const part = context2.getSectionInfo(el);
      const section = part?.text.split("\n").slice(part.lineStart, part.lineEnd + 1).join("\n") || "";
      const rows2 = sentences(section);
      if (!rows2.length && part && part.text.split("\n").length <= part.lineEnd - part.lineStart + 2)
        rows2.push(...sentences(part.text));
      const draw = (db) => {
        restore?.();
        restore = void 0;
        const paragraphs = el.matches("p") ? [el] : Array.from(el.querySelectorAll("p"));
        const undo = [];
        const pending = [...rows2];
        for (const p of paragraphs.length ? paragraphs : [el]) {
          if (p.hasAttribute("data-mousa-block")) continue;
          const i = pending.findIndex(
            (r) => strip(r.line).trimEnd() === p.textContent?.trimEnd()
          );
          const row = i < 0 || source.startsWith(examples) ? void 0 : pending.splice(i, 1)[0];
          if (source.startsWith(texts) && !row) continue;
          undo.push(this.renderReading(p, db.index, source, row, db));
        }
        restore = () => undo.forEach((fn) => fn());
      };
      const cleanup = () => {
        restore?.();
        restore = void 0;
        this.sections.delete(draw);
        this.readingCleanups.delete(cleanup);
      };
      child.onunload = cleanup;
      context2.addChild(child);
      this.sections.add(draw);
      this.readingCleanups.add(cleanup);
      if (this.readingDB) draw(this.readingDB);
    });
    this.app.workspace.onLayoutReady(() => {
      this.app.workspace.trigger?.("parse-style-settings");
      if (!this.readingStopped) {
        this.rebuildPending = true;
        void this.loadReading().catch(problem);
        this.schedule();
      }
    });
    this.addCommand({
      id: "rebuild-sources",
      name: "\u91CD\u5EFA\u8BFE\u6587\u5173\u8054\u4E0E\u6C47\u603B",
      callback: () => {
        this.rebuildPending = this.reportPending = true;
        this.schedule();
      }
    });
    this.addCommand({
      id: "refresh-lessons",
      name: "\u5237\u65B0\u9605\u8BFB\u7B14\u8BB0\u6C47\u603B",
      callback: () => this.refresh().then(() => new import_obsidian8.Notice("\u9605\u8BFB\u6C47\u603B\u5DF2\u68C0\u67E5")).catch(problem)
    });
    const action = (id2, name, fn) => this.addCommand({
      id: id2,
      name,
      editorCallback: (_, view) => {
        if (view instanceof import_obsidian8.MarkdownView) fn(view).catch(problem);
      }
    });
    this.addCommand({
      id: "import",
      name: "\u5BFC\u5165\u8BFE\u6587\uFF08\u7C98\u8D34 / Markdown\uFF09",
      callback: () => this.importer()
    });
    this.addRibbonIcon("book-open", "Mo\xFBsa \xB7 \u5BFC\u5165\u8BFE\u6587", () => this.importer());
    this.addCommand({
      id: "convert-reading",
      name: "\u539F\u5730\u8F6C\u6362\u4E3A\u9605\u8BFB\u7B14\u8BB0\uFF08Mo\xFBsa \u8BFE\u6587\uFF09",
      callback: () => {
        const view = this.app.workspace.getActiveViewOfType(import_obsidian8.MarkdownView);
        if (!view?.file)
          return void new import_obsidian8.Notice("\u8BF7\u5148\u6253\u5F00 01 Reading \u5185\u7684\u8BFE\u6587\u539F\u7A3F");
        return this.convert(view).catch(problem);
      }
    });
    action("word", "\u9009\u8BCD\uFF1A\u6536\u5F55\u8BCD\u5F62\u6216\u6D88\u6B67", (v) => this.word(v));
    action("edit-form", "\u9009\u8BCD\uFF1A\u4FEE\u6B63\u5173\u8054\u6216\u8865\u5145\u5F62\u6001", (v) => this.word(v));
    action("sentence", "\u6458\u5F55\u4F8B\u53E5\uFF1A\u9009\u533A\u6216\u5F53\u524D\u6574\u53E5", (v) => this.extract(v));
    action("related", "\u67E5\u770B\u5173\u8054\u4F8B\u53E5\uFF08\u5F53\u524D\u53E5\u6216\u9009\u533A\uFF09", (v) => this.related(v));
    action("scan", "\u91CD\u65B0\u5339\u914D\u5DF2\u586B\u8BCD\u5F62", (v) => this.scan(v));
    action("review", "\u56DE\u987E\u672C\u7BC7\u8BFE\u6587", (v) => this.review(v));
    action("paradigm", "\u9009\u62E9\u53D8\u4F4D\u8303\u5F0F", (v) => this.paradigm(v));
    action("lemma", "\u8865\u5168\u6216\u4FEE\u6B63 lemma", (v) => this.lemma(v));
  }
  // 直接转换当前编辑器，不创建第二份阅读文件。仅处理纯文本，复杂 Markdown 交由用户先划分正文。
  async convert(v) {
    const f = v.file;
    if (!f?.path.startsWith(texts))
      throw Error("\u8BF7\u5148\u5728 01 Reading \u5185\u6253\u5F00\u539F\u6587\u7B14\u8BB0");
    const path = f.path, preview = v.getMode?.() === "preview";
    const raw = preview ? await this.v().read(f) : v.editor.getValue();
    if (raw.includes(start) || sentences(raw).length)
      throw Error("\u5DF2\u6709\u9605\u8BFB\u7ED3\u6784\u6216\u53E5\u5757\uFF0C\u4E0D\u91CD\u590D\u8F6C\u6362");
    if (this.v().getMarkdownFiles().some((x) => x !== f && norm(x.basename) === norm(f.basename)))
      throw Error("\u6709\u540C\u540D\u7B14\u8BB0\uFF0C\u8BF7\u5148\u6539\u540D\u4EE5\u514D\u6765\u6E90\u94FE\u63A5\u6B67\u4E49");
    const front = raw.match(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---(?=\r?\n|$)/)?.[0] || "";
    if (!front && raw.startsWith("---")) throw Error("\u8BF7\u68C0\u67E5\u6587\u9996\u5C5E\u6027\u533A");
    const info = meta(raw), body = raw.slice(front.length).trim(), h = body.match(/^# +([^\n]+)(?:\n|$)/);
    const content = body.slice(h?.[0].length || 0).trim();
    if (!content) throw Error("\u5148\u7C98\u8D34\u8BFE\u6587\u6B63\u6587");
    if (/\[\[|```|~~~|<!--|^#{1,6} |\[.*?\]\(|\^[\w-]+\s*$/m.test(content))
      throw Error(
        "\u6B63\u6587\u5DF2\u6709\u94FE\u63A5\u3001\u5757\u6807\u8BB0\u6216\u5176\u4ED6\u7AE0\u8282\uFF0C\u8BF7\u4F7F\u7528\u7EAF\u539F\u6587\u7B14\u8BB0\uFF0C\u907F\u514D\u4E22\u5931\u6807\u6CE8"
      );
    const b = new Box(this.app, "\u539F\u5730\u8F6C\u6362 \xB7 " + f.basename), unit = b.input("\u5355\u5143\u7F16\u53F7", String(info.\u5355\u5143 || f.basename));
    const area = b.input(
      "\u5206\u53E5\u9884\u89C8 \xB7 \u53EF\u5408\u5E76\u6216\u62C6\u884C\uFF0C\u6BCF\u884C\u4E00\u4E2A\u53E5\u5757",
      cut(content).join("\n"),
      true
    );
    b.note(
      "\u786E\u8BA4\u540E\u66F4\u65B0\u5F53\u524D\u6587\u4EF6\uFF0C\u539F\u8DEF\u5F84\u3001\u6587\u9996\u5C5E\u6027\u548C\u4E00\u7EA7\u6807\u9898\u4FDD\u7559\u3002\u6B63\u6587\u5C06\u6309\u9884\u89C8\u66FF\u6362\uFF0C\u539F\u7A3F\u53E6\u5B58\u5230\u63D2\u4EF6\u5907\u4EFD\u76EE\u5F55\u3002"
    );
    b.button("\u786E\u8BA4\u539F\u5730\u8F6C\u6362", async () => {
      const lines = area.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      if (!lines.length) throw Error("\u8BF7\u4FDD\u7559\u6B63\u6587");
      const code = safe(unit.value), date = String(info.\u5B66\u4E60\u65E5\u671F || day()).slice(0, 10);
      const db = await this.relations();
      let result = page(
        code,
        lines.map((s) => s + " ^lx-" + uid()).join("\n\n"),
        date
      );
      if (h) result = result.replace(/^# .+$/m, () => h[0].trim());
      if (front) {
        let header = field(front, "\u5355\u5143", code);
        if (!info.\u5B66\u4E60\u65E5\u671F) header = field(header, "\u5B66\u4E60\u65E5\u671F", date);
        result = result.replace(/^---\n[\s\S]*?\n---/, () => header);
      }
      result = summarize(f.basename, result, db);
      const check = () => {
        if (v.file !== f || f.path !== path || v.getMode?.() === "preview" !== preview || !preview && v.editor.getValue() !== raw)
          throw Error("\u9884\u89C8\u671F\u95F4\u539F\u7A3F\u6216\u89C6\u56FE\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u8F6C\u6362");
      };
      check();
      const dir = this.manifest.dir + "/backups", adapter = this.v().adapter;
      if (!await adapter.exists(dir)) await adapter.mkdir(dir);
      await adapter.write(dir + "/" + f.basename + "-" + uid() + ".txt", raw);
      check();
      if (preview) {
        await this.v().process(f, (current) => {
          check();
          if (current !== raw) throw Error("\u9884\u89C8\u671F\u95F4\u539F\u7A3F\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u8F6C\u6362");
          return result;
        });
      } else {
        const ed = v.editor;
        ed.replaceRange(result, ed.offsetToPos(0), ed.offsetToPos(raw.length));
        await v.save();
      }
      new import_obsidian8.Notice(`\u5DF2\u539F\u5730\u8F6C\u6362 ${lines.length} \u4E2A\u53E5\u5757`);
    });
    b.open();
  }
  importer() {
    const b = new Box(this.app, "\u5BFC\u5165\u53E4\u5E0C\u814A\u8BED\u8BFE\u6587");
    const unit = b.input("\u5355\u5143\u7F16\u53F7\uFF0C\u5982 ATH-1-01A"), title = b.input("\u9605\u8BFB\u7B14\u8BB0\u6587\u4EF6\u540D\uFF08\u9ED8\u8BA4\u4F7F\u7528\u5355\u5143\u7F16\u53F7\uFF09");
    const source = b.select("\u4ECE\u4ED3\u5E93\u4E2D\u7684 Markdown \u8BFB\u53D6", [
      "\u7C98\u8D34\u6587\u672C",
      ...this.v().getMarkdownFiles().map((f) => f.path)
    ]);
    const pick = b.contentEl.createEl("input", {
      attr: { type: "file", accept: ".md,.markdown,.txt" }
    });
    const area = b.input("\u539F\u6587 \xB7 \u5BFC\u5165\u751F\u6210\u65B0\u526F\u672C\uFF0C\u539F\u6587\u4EF6\u4E0D\u53D8", "", true);
    pick.onchange = () => {
      pick.files?.[0]?.text().then((s) => area.value = s).catch(problem);
    };
    source.onchange = () => {
      if (source.selectedIndex)
        this.v().read(this.file(source.value)).then((s) => area.value = s).catch(problem);
    };
    b.note(
      "\u5BFC\u5165\u7EAF\u6B63\u6587\u3002\u7C97\u5207\u540E\u6BCF\u884C\u4E00\u53E5\uFF0C\u53EF\u624B\u52A8\u5408\u5E76\u6216\u62C6\u5F00\uFF1B\u4E0D\u4F1A\u7ED9\u6574\u7BC7\u8BFE\u6587\u521B\u5EFA\u8BCD\u6761\u6216\u4F8B\u53E5\u3002"
    );
    let preview = "";
    pick.addEventListener("change", () => preview = "");
    source.addEventListener("change", () => preview = "");
    b.button(
      "\u7C97\u5207\u9884\u89C8",
      async () => {
        area.value = cut(area.value).join("\n");
        preview = area.value;
      },
      true
    );
    b.button("\u786E\u8BA4\u5BFC\u5165", async () => {
      const u = safe(unit.value), t = safe(title.value || u);
      const lines = preview ? area.value.split(/\r?\n/).map((x) => x.trim()).filter(Boolean) : cut(area.value);
      if (!lines.length) throw Error("\u8BF7\u5148\u653E\u5165\u8BFE\u6587");
      if (this.v().getMarkdownFiles().some((f2) => norm(f2.basename) === norm(t)))
        throw Error("\u540C\u540D\u8BFE\u6587\u5DF2\u5B58\u5728\uFF0C\u4E0D\u4F1A\u8986\u76D6");
      const body = lines.map((s) => s + " ^lx-" + uid()).join("\n\n");
      const f = await this.v().create(
        courses + t + ".md",
        summarize(t, page(u, body, day()), await this.relations())
      );
      await this.openFile(f);
      new import_obsidian8.Notice(
        `\u5DF2\u5BFC\u5165 ${lines.length} \u4E2A\u53E5\u5757\uFF0C${lines.flatMap(tokens).length} \u4E2A\u5E0C\u814A\u8BED\u8BCD\u6B21\u3002`
      );
    });
    b.open();
  }
  async template(kind, title) {
    return (await this.v().read(this.file("90 Templates/" + kind + "\u6A21\u677F.md"))).replaceAll("{{title}}", title).replaceAll("{{date}}", day());
  }
  context(v) {
    const f = v.file, ed = v.editor, raw = ed.getValue(), rows2 = sentences(raw);
    if (!f.path.startsWith(texts) || !rows2.length)
      throw Error("\u8BF7\u5728\u5DF2\u5BFC\u5165\u7684\u8BFE\u6587\u7F16\u8F91\u6A21\u5F0F\u4E2D\u4F7F\u7528");
    const a = ed.posToOffset(ed.getCursor("from")), z = ed.posToOffset(ed.getCursor("to")), row = rows2.find((r) => a >= r.offset && a <= r.offset + r.line.length);
    const check = () => {
      if (v.file !== f || ed.getValue() != raw)
        throw Error("\u8BFE\u6587\u5DF2\u6539\u53D8\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
    };
    return {
      raw,
      ed,
      rows: rows2,
      row,
      f,
      a,
      z,
      check,
      unit: `[[${f.basename}]]`
    };
  }
  async scan(v) {
    const { rows: rows2 } = this.context(v), idx = await this.index();
    const count = rows2.reduce(
      (n, r) => n + tokens(r.line).filter((w) => idx.resolveWord(w, r.id)).length,
      0
    );
    new import_obsidian8.Notice(`\u5339\u914D\u5230 ${count} \u4E2A\u8BCD\u6B21\uFF0C\u672A\u5199\u5165\u6B63\u6587\u3002`);
  }
  async word(v) {
    return this.wordAt(this.context(v));
  }
  async wordAt({ row, f, a, z, check }) {
    if (!row) throw Error("\u8BF7\u5728\u53E5\u5185\u9009\u8BCD");
    const words = tokens(row.line);
    const ws = words.filter(
      (w2) => z > a ? w2.end > a - row.offset && w2.start < z - row.offset : w2.start <= a - row.offset && w2.end >= a - row.offset
    );
    if (ws.length !== 1) throw Error("\u8BF7\u53EA\u9009\u4E00\u4E2A\u8BCD\uFF0C\u6216\u628A\u5149\u6807\u653E\u5728\u8BCD\u5185");
    const w = ws[0], idx = await this.index(), hits = idx.matches(w, row.id), candidates = idx.candidates(w.form);
    const resolved = idx.resolveWord(w, row.id);
    const current = target(w.target) || resolved?.entry.name || "";
    const exact = [...new Set(hits.map((h) => h.entry.name))];
    const b = new Box(this.app, `${w.form} \xB7 \u7B2C ${w.ordinal} \u8BCD`);
    b.contentEl.addClass("mousa-word-card");
    const contextLine = b.note(strip(row.line.slice(0, w.start)));
    contextLine.createEl("mark", { text: w.form });
    contextLine.appendText(strip(row.line.slice(w.end)));
    contextLine.addClass("mousa-context");
    const search = b.input("\u68C0\u7D22\u8BCD\u6761");
    search.setAttribute("type", "search");
    search.placeholder = "\u8F93\u5165\u8BCD\u5178\u5F62\u3001\u5DF2\u5F55\u5165\u8BCD\u5F62\u6216\u62C9\u4E01\u8F6C\u5199";
    const names = [
      "\u65B0\u5EFA\u8BCD\u6761",
      .../* @__PURE__ */ new Set([
        ...exact,
        ...candidates,
        ...this.files(lex).map((f2) => f2.basename)
      ])
    ];
    const existing = b.select("\u5173\u8054\u8BCD\u6761", names);
    existing.addClass("mousa-entry-list");
    const keys = new Map(
      idx.entries.map((e) => [
        e.name,
        [e.name, e.structured.lexeme.lemma, ...e.forms.keys()].map(searchKey)
      ])
    );
    if (current) existing.value = current;
    if (!current && exact.length > 1) {
      existing.selectedIndex = -1;
    }
    const initialForm = w.form.normalize("NFD").replace(/\u0300/g, "\u0301").normalize("NFC");
    const info = b.note("");
    b.contentEl.addClass("mousa-structured-card");
    const editorContext = { ...greekContext(), spellings: greekSpellings };
    const lessonPath = f.path;
    let revision = 0;
    const change = () => {
      const version = ++revision;
      while (info.nextSibling) info.nextSibling.remove();
      info.textContent = "";
      const name = existing.value;
      if (!name) {
        info.textContent = "\u8BF7\u9009\u62E9\u5DF2\u6709\u8BCD\u6761\uFF0C\u6216\u65B0\u5EFA\u8BCD\u6761\u3002";
        return;
      }
      const create = existing.selectedIndex === 0;
      const entry = idx.entries.find((e) => e.name === name), data = entry?.structured;
      const target2 = create ? void 0 : this.files(lex).find((file) => file.basename === name);
      const commit = async (action) => {
        const docs = await this.documents(lex), now = readingIndex(docs);
        if (now.issues.length) throw Error(now.issues.join("\uFF1B"));
        if (now.entries.some(
          (e) => (create || e.name !== name) && e.occurrences.some(sameOccurrence(row.id, w))
        ))
          throw Error("\u8BF7\u5148\u53D6\u6D88\u5176\u4ED6\u8BCD\u6761\u7684\u4EBA\u5DE5\u5173\u8054");
        if (action.kind === "create")
          action.entry.template = await readEntryTemplate(this.app);
        const updated = lessonEntry(action, w, row.id, f.basename, docs);
        await check();
        if (f.path !== lessonPath || this.v().getAbstractFileByPath(lessonPath) !== f || version !== revision || existing.value !== name)
          throw Error("\u8BFE\u6587\u6216\u6240\u9009\u8BCD\u6761\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u8BD5");
        if (create) {
          const path = lex + updated.name + ".md";
          if (this.v().getAbstractFileByPath(path) || this.files(lex).some(
            (file) => key(file.basename) === key(updated.name)
          ))
            throw Error("\u5DF2\u6709\u540C\u540D\u8BCD\u6761\uFF0C\u8BF7\u9009\u62E9\u5173\u8054");
          await this.v().create(path, updated.raw);
        } else {
          if (!target2 || !data || target2.basename !== name || this.v().getAbstractFileByPath(target2.path) !== target2 || this.hasPendingEdits(target2, data.raw))
            throw Error("\u8BCD\u6761\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
          await this.saveHeadword(target2, data.raw, updated.raw, updated.name);
        }
        new import_obsidian8.Notice("\u5DF2\u5173\u8054 " + updated.name);
      };
      if (create) {
        mountMorphologyEditor(
          b,
          editorContext,
          {
            kind: "create",
            save: (entry2, draft) => commit({
              kind: "create",
              entry: entry2,
              draft,
              day: day()
            })
          },
          initialForm
        );
        return;
      }
      if (!data || !entry) {
        info.textContent = "\u65E7\u683C\u5F0F\u53EA\u8BFB\u6216\u8BCD\u6761\u65E0\u6CD5\u89E3\u6790\uFF0C\u8BF7\u68C0\u67E5\u5E76\u8FC1\u79FB\u540E\u518D\u7F16\u8F91\u3002";
        return;
      }
      const prior = entry.occurrences.find(sameOccurrence(row.id, w));
      mountMorphologyEditor(
        b,
        editorContext,
        {
          kind: "edit",
          data,
          hits: hits.filter((h) => h.entry === entry),
          prior,
          save: (changes) => commit({
            kind: "existing",
            name,
            data,
            ...changes
          })
        },
        initialForm
      );
    };
    search.oninput = () => {
      const { key: query, matches } = lexemeQuery(search.value), prior = existing.value;
      existing.empty();
      for (const name of names)
        if (!query || name === names[0] || (keys.get(name) || [searchKey(name)]).some(matches))
          existing.createEl("option", { text: name, value: name });
      existing.size = query ? Math.min(6, Math.max(2, existing.options.length)) : 1;
      if (query) existing.selectedIndex = -1;
      else existing.value = prior || names[0];
      change();
      if (query && existing.options.length === 1)
        info.textContent = "\u672A\u627E\u5230\u5339\u914D\u7684\u8BCD\u6761\uFF0C\u53EF\u4EE5\u65B0\u5EFA\u3002";
    };
    search.onkeydown = (e) => {
      if (!e.isComposing && e.key === "Enter" && existing.options.length === 2 && search.value.trim()) {
        e.preventDefault();
        existing.selectedIndex = 1;
        change();
      }
    };
    existing.onchange = change;
    change();
    b.open();
  }
  async extract(v) {
    return this.extractAt(this.context(v));
  }
  async extractAt({ row, f, a, z, raw, unit, check }) {
    const parts = excerpt(
      raw,
      a === z && row ? row.offset : a,
      a === z && row ? row.offset + row.line.length : z
    );
    if (!parts.length) throw Error("\u8BF7\u9009\u53D6\u6B63\u6587\u7247\u6BB5\uFF0C\u6216\u5C06\u5149\u6807\u653E\u5728\u76EE\u6807\u53E5\u5185");
    const b = new Box(this.app, "\u6458\u5F55\u4F8B\u53E5 \xB7 " + parts.length + " \u4E2A\u53E5\u5757"), name = b.input("\u4F8B\u53E5\u540D", f.basename + "-" + uid().slice(0, 6));
    b.note(parts.map((p) => p.text).join("\n"));
    b.button("\u4FDD\u5B58\u4F8B\u53E5", async () => {
      await check();
      const t = safe(name.value);
      let data = await this.template("\u4F8B\u53E5", t);
      data = field(data, "\u6765\u6E90\u5355\u5143", unit);
      const origins = parts.map(
        (p) => `- [[${f.basename}#^${p.id}|\u56DE\u5230\u539F\u53E5]] \xB7 \u5B57\u7B26 ${p.from + 1}\u2013${p.to}`
      ).join("\n");
      data = data.replace(
        "## \u539F\u53E5",
        "## \u539F\u6587\u4F4D\u7F6E\n\n" + origins + "\n\n## \u539F\u53E5\n\n" + parts.map((p) => p.text).join("\n\n")
      );
      await this.v().create(examples + t + ".md", data);
      new import_obsidian8.Notice("\u5DF2\u6458\u5F55 " + t + "\uFF0C\u53EF\u7EE7\u7EED\u9605\u8BFB\u3002");
    });
    b.open();
  }
  async lemma(v) {
    const f = v.file;
    if (!f.path.startsWith(lex)) throw Error("\u8BF7\u6253\u5F00\u9700\u8981\u8865\u6B63\u7684\u8BCD\u6761");
    await v.save();
    const raw = await this.v().read(f);
    const data = indexEntry(f, raw);
    const old = f.basename, b = new Box(this.app, "\u8865\u6B63 lemma \xB7 " + old), inbox = b.input("\u65B0\u8BCD\u5934", data.lexeme.lemma);
    b.note("\u4FDD\u7559\u539F\u6587\u663E\u793A\u3001\u5B66\u4E60\u65E5\u671F\u548C\u6765\u6E90\u3002\u91CD\u540D\u65F6\u505C\u6B62\uFF0C\u4E0D\u5408\u5E76\u8986\u76D6\u3002");
    b.button("\u786E\u8BA4\u8865\u6B63", async () => {
      const name = safe(inbox.value);
      if (!simple.test(name)) throw Error("\u8BF7\u586B\u4E00\u4E2A\u5E0C\u814A\u8BED\u8BCD\u5934");
      await this.saveHeadword(f, raw, raw, name);
      new import_obsidian8.Notice("\u5DF2\u66F4\u65B0\u8BCD\u5934\uFF0C\u539F\u6587\u663E\u793A\u5F62\u5F0F\u4FDD\u7559\u3002");
    });
    b.open();
  }
  /** 两个入口共用词头保存。先核对重名和快照，再提交；改名失败时仅回滚自己的写入。 */
  async saveHeadword(f, raw, updated, name) {
    const old = f.basename, prev = f.path, dest = old === name ? prev : lex + name + ".md";
    if (dest !== prev && (this.v().getAbstractFileByPath(dest) || this.v().getMarkdownFiles().some(
      (other) => other !== f && [norm(old), norm(name)].includes(norm(other.basename))
    )))
      throw Error("\u5DF2\u6709\u540C\u540D\u6587\u4EF6\uFF0C\u8BF7\u5148\u6838\u5BF9");
    await this.v().process(f, (current) => {
      if (current !== raw) throw Error("\u8BCD\u6761\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00");
      return updated;
    });
    if (dest === prev) return;
    try {
      await this.app.fileManager.renameFile(f, dest);
    } catch (error) {
      if (f.path === prev)
        await this.v().process(
          f,
          (current) => current === updated ? raw : current
        );
      throw error;
    }
    for (const note of this.v().getMarkdownFiles().filter((n) => !n.path.startsWith("90 Templates/"))) {
      const patch = (s) => s.replace(
        /```[^]*?```|`[^`\n]*`|\[\[([^\]#|\n]+)(?=[#|\]])/g,
        (whole, k) => k === old ? "[[" + name : k === prev.slice(0, -3) ? "[[" + dest.slice(0, -3) : whole
      );
      const src = await this.v().read(note);
      if (note.path.startsWith(lex) && !hasStructuredMarkers(src)) continue;
      if (patch(src) !== src) await this.v().process(note, patch);
    }
  }
  async review(v) {
    const { rows: rows2, f, ed, check } = this.context(v), idx = await this.index(), b = new Box(this.app, "\u56DE\u987E \xB7 " + f.basename);
    const all = rows2.flatMap(
      (r) => tokens(r.line).map((w) => ({
        w: {
          ...w,
          target: w.target || idx.resolveWord(w, r.id)?.entry.name || ""
        },
        r
      }))
    ), unknown = all.filter((x) => !x.w.target);
    b.note(
      `${rows2.length} \u4E2A\u53E5\u5757 \xB7 ${all.length} \u8BCD\u6B21 \xB7 ${unknown.length} \u672A\u8FDE\u63A5\uFF08\u542B\u9700\u6D88\u6B67\uFF09`
    );
    const jump = (file) => b.button(file.basename, () => this.openFile(file));
    b.note("\u672C\u7BC7\u521B\u5EFA\u7684\u8BCD\u6761\uFF08\u542B\u5F85\u8865\uFF09");
    for (const file of this.files(lex)) {
      const data = meta(await this.v().cachedRead(file));
      if (target(data.\u9996\u89C1\u4F8B\u53E5) === key(f.basename)) jump(file);
    }
    b.note("\u5DF2\u6458\u5F55\u7684\u4F8B\u53E5");
    const origins = (await this.relations()).origins.get(key(f.basename)) || [];
    const linked = new Set(origins.map(({ doc }) => doc.name));
    for (const file of this.files(examples))
      if (linked.has(file.basename)) jump(file);
    b.note("\u5DF2\u8FDE\u63A5\u8BCD\u6761");
    for (const target2 of new Set(
      all.map((x) => x.w.target.split("#")[0]).filter(Boolean)
    )) {
      const entry = this.files(lex).find((x) => x.basename === target2);
      if (entry) jump(entry);
    }
    b.note("\u672A\u8FDE\u63A5\u8BCD\u6B21 \xB7 \u70B9\u51FB\u5B9A\u4F4D\u5E76\u5904\u7406");
    for (const { w, r } of unknown) {
      const hits = idx.matches(w, r.id);
      b.button(
        `${rows2.indexOf(r) + 1}.${w.ordinal} ${w.form} \xB7 ${hits.length > 1 ? "\u6D88\u6B67" : hits.length ? "\u5F85\u5339\u914D" : idx.candidates(w.form).length ? "\u6709\u5019\u9009" : "\u672A\u8BC6\u522B"}`,
        async () => {
          check();
          ed.setSelection(
            ed.offsetToPos(r.offset + w.start),
            ed.offsetToPos(r.offset + w.end)
          );
          ed.scrollIntoView(
            { from: ed.getCursor("from"), to: ed.getCursor("to") },
            true
          );
          await this.word(v);
        }
      );
    }
    b.open();
  }
};
