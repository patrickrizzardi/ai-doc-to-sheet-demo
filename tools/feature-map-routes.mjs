import { readFileSync } from 'node:fs';
import path from 'node:path';

import { parseSync } from 'oxc-parser';

const APP_DIR = 'client/app';
const ROOT_LAYOUT = `${APP_DIR}/layout.tsx`;
const LAYER_NAMES = ['layout', 'template', 'loading', 'error', 'not-found'];
const TSX_ONLY_NAMES = new Set(['page', ...LAYER_NAMES]);
const SCRIPT_FILE = /\.[cm]?[jt]sx?$/;
const SLOT_SEGMENT = /^@/;
const INTERCEPT_SEGMENT = /^(?:\(\.{1,3}\))+/;
const CATCH_ALL_SEGMENT = /^\[\[?\.\.\./;
const GROUP_SEGMENT = /^\([^)]+\)$/;
const DYNAMIC_SEGMENT = /^\[([A-Za-z0-9_]+)\]$/;
const PRIVATE_SEGMENT = /^_/;
const BRACKET_OR_PAREN = /[[\]()]/;
const TRANSPARENT_TYPES = new Set([
  'ParenthesizedExpression',
  'TSAsExpression',
  'TSSatisfiesExpression',
  'TSNonNullExpression',
  'TSTypeAssertion',
]);
const FUNCTION_TYPES = new Set([
  'ArrowFunctionExpression',
  'FunctionExpression',
  'FunctionDeclaration',
]);
const NOT_HAND_EDITABLE = 'Do not hand-edit feature-map.json.';
const PACKAGE_NAME = /^(?:@[^/]+\/)?[^/]+/;
const packageJson = JSON.parse(readFileSync('package.json', 'utf8'));
const DEPENDENCY_NAMES = new Set([
  ...Object.keys(packageJson.dependencies ?? {}),
  ...Object.keys(packageJson.devDependencies ?? {}),
]);

const isPackageImport = (source) => DEPENDENCY_NAMES.has(PACKAGE_NAME.exec(source)?.[0] ?? '');

export const isRouteFile = () => false;

const readerError = (message) => new Error(`${message} ${NOT_HAND_EDITABLE}`);

const unwrap = (node) => (TRANSPARENT_TYPES.has(node.type) ? unwrap(node.expression) : node);

const directoryParts = (file) =>
  file
    .slice(APP_DIR.length + 1)
    .split('/')
    .slice(0, -1);

const stemOf = (file) => path.posix.basename(file).split('.')[0];

const isPrivate = (file) => directoryParts(file).some((segment) => PRIVATE_SEGMENT.test(segment));

const refused = (what, file) =>
  readerError(
    `${file} uses ${what}. The App Router reader refuses @slot, intercepting ((.)) and catch-all ([...x]) routes, because it cannot say which URL they serve. Restructure the route tree.`,
  );

const routeSegmentOf = (segment, file) => {
  if (SLOT_SEGMENT.test(segment)) throw refused(`the parallel route slot "${segment}"`, file);
  if (INTERCEPT_SEGMENT.test(segment)) throw refused(`the intercepting route "${segment}"`, file);
  if (CATCH_ALL_SEGMENT.test(segment)) throw refused(`the catch-all segment "${segment}"`, file);
  if (GROUP_SEGMENT.test(segment)) return null;
  const dynamic = DYNAMIC_SEGMENT.exec(segment);
  if (dynamic !== null) return `:${dynamic[1]}`;
  if (BRACKET_OR_PAREN.test(segment)) {
    throw readerError(
      `${file} has the folder "${segment}", which is not a literal, a (group) or a [param].`,
    );
  }
  return segment;
};

const checkFile = (file) => {
  for (const segment of directoryParts(file)) routeSegmentOf(segment, file);
  if (TSX_ONLY_NAMES.has(stemOf(file)) && SCRIPT_FILE.test(file) && !file.endsWith('.tsx')) {
    throw readerError(
      `${file} is not a .tsx file. The App Router reader reads page, layout, template, loading, error and not-found files only as .tsx, so this one would be left off the map. Rename it to .tsx.`,
    );
  }
};

const indexDeclaration = (declaration, declarations) => {
  if (declaration.type === 'FunctionDeclaration' && declaration.id) {
    declarations.set(declaration.id.name, declaration);
  }
  if (declaration.type !== 'VariableDeclaration') return;
  for (const declarator of declaration.declarations) {
    if (declarator.id.type === 'Identifier' && declarator.init) {
      declarations.set(declarator.id.name, declarator.init);
    }
  }
};

const indexSource = (file) => {
  const { program, errors } = parseSync(file, readFileSync(file, 'utf8'));
  if (errors.length > 0) {
    throw readerError(`${file} cannot be parsed (${errors[0].message}). Fix the syntax error.`);
  }
  const imports = new Map();
  const declarations = new Map();
  for (const statement of program.body) {
    if (statement.type === 'ImportDeclaration') {
      for (const specifier of statement.specifiers) {
        imports.set(specifier.local.name, statement.source.value);
      }
    } else {
      indexDeclaration(statement.declaration ?? statement, declarations);
    }
  }
  return { program, imports, declarations };
};

const defaultExportOf = (program) => {
  for (const statement of program.body) {
    if (statement.type === 'ExportDefaultDeclaration') return { node: statement.declaration };
    const specifiers = statement.type === 'ExportNamedDeclaration' ? statement.specifiers : [];
    const reExport = specifiers.find(
      (specifier) => (specifier.exported.name ?? specifier.exported.value) === 'default',
    );
    if (reExport !== undefined) {
      return statement.source === null
        ? { node: reExport.local }
        : { source: statement.source.value };
    }
  }
  return null;
};

const returnStatementsOf = (node) => {
  if (node === null || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap(returnStatementsOf);
  if (FUNCTION_TYPES.has(node.type)) return [];
  const nested = Object.values(node).flatMap(returnStatementsOf);
  return node.type === 'ReturnStatement' ? [node, ...nested] : nested;
};

const elementNameOf = (node) => {
  const element = unwrap(node);
  const isNamed =
    element.type === 'JSXElement' && element.openingElement.name.type === 'JSXIdentifier';
  return isNamed ? element.openingElement.name.name : null;
};

const shownSourceOf = (fn, imports, pageFile) => {
  const returned =
    fn.body.type === 'BlockStatement'
      ? returnStatementsOf(fn.body).map((statement) => statement.argument)
      : [fn.body];
  const name = returned.length === 1 && returned[0] !== null ? elementNameOf(returned[0]) : null;
  const source = name === null ? undefined : imports.get(name);
  if (source === undefined || isPackageImport(source)) {
    throw readerError(
      `${pageFile} has a default export that does not return exactly one JSX element whose tag is a component imported from a project file, so its feature cannot be derived. Write the page as a function with one return of <View />, with View imported from client/features/<feature>/. A wrapper element such as <Suspense> or <Fragment>, a second return, or a tag imported from a package is refused.`,
    );
  }
  return source;
};

const viewSourceOf = (pageFile) => {
  const { program, imports, declarations } = indexSource(pageFile);
  const exported = defaultExportOf(program);
  if (exported === null) {
    throw readerError(
      `${pageFile} has no default export, so Next cannot render it and its feature cannot be derived. Export the page component as the default export.`,
    );
  }
  if (exported.source !== undefined) return exported.source;
  const node = unwrap(exported.node);
  if (node.type === 'Identifier' && imports.has(node.name)) return imports.get(node.name);
  const declared = node.type === 'Identifier' ? declarations.get(node.name) : node;
  const fn = declared === undefined ? null : unwrap(declared);
  if (fn === null || !FUNCTION_TYPES.has(fn.type)) {
    throw readerError(
      `${pageFile} has a default export that is not a function, a re-export or an imported view, so its feature cannot be derived. Export a function that returns <View />, or re-export the view.`,
    );
  }
  return shownSourceOf(fn, imports, pageFile);
};

const layerFilesOf = (pageFile, fileSet) => {
  const parts = directoryParts(pageFile);
  const directories = [
    APP_DIR,
    ...parts.map((_, depth) => `${APP_DIR}/${parts.slice(0, depth + 1).join('/')}`),
  ];
  return directories
    .flatMap((directory) => LAYER_NAMES.map((name) => `${directory}/${name}.tsx`))
    .filter((file) => file !== ROOT_LAYOUT && fileSet.has(file));
};

const leafOf = (pageFile, { fileSet, resolveImport }) => {
  const segments = directoryParts(pageFile)
    .map((segment) => routeSegmentOf(segment, pageFile))
    .filter((segment) => segment !== null);
  const fullPath = `/${segments.join('/')}`;
  const source = viewSourceOf(pageFile);
  if (isPackageImport(source)) {
    throw readerError(
      `Route "${fullPath}" (${pageFile}) shows \`${source}\`, an import from a package, so its feature cannot be derived. A page shows one view imported from a project file in client/features/<feature>/.`,
    );
  }
  const viewFile = resolveImport(source, pageFile);
  if (viewFile === undefined) {
    throw readerError(
      `Route "${fullPath}" (${pageFile}) shows \`${source}\`, which is not an existing project file, so its feature cannot be derived. Import the view from the file that holds it, in client/features/<feature>/.`,
    );
  }
  return {
    fullPath,
    routeFile: pageFile,
    viewFile,
    seeds: [pageFile, viewFile, ...layerFilesOf(pageFile, fileSet)],
  };
};

export const readRoutes = async ({ files, fileSet, resolveImport, isProduction }) => {
  const routable = files.filter(
    (file) => file.startsWith(`${APP_DIR}/`) && isProduction(file) && !isPrivate(file),
  );
  for (const file of routable) checkFile(file);
  const pages = routable.filter((file) => stemOf(file) === 'page');
  const leaves = pages.map((pageFile) => leafOf(pageFile, { fileSet, resolveImport }));
  return { leaves, sharedFiles: [] };
};
