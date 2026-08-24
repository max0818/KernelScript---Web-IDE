// 7_Assembler.js — ГЛАВНЫЙ МОДУЛЬ

class TokensAssembler extends BaseParser {
    constructor(code) {
        super();

		// ⭐ ВСЕГДА ОЧИЩАЕМ ПЕРЕД НОВЫМ ПАРСИНГОМ
        PositionManager.clear();
        
        // ⭐ Токенизируем код
        const lexer = new KernelScriptLexer(code);
        const tokens = lexer.tokenize();
        
        // ⭐ ИНИЦИАЛИЗИРУЕМ PositionManager (с автоматической очисткой)
        PositionManager.init(tokens);
    }
    
    parse() {
        const body = [];
        
        while (!this.isEnd()) {
            this.skipComments();
            if (this.isEnd()) break;
            
            const stmt = this.parseTopLevel();
            if (stmt) body.push(stmt);
        }
        
        // ⭐ ПОСЛЕ ПАРСИНГА — ОЧИЩАЕМ!
        this.cleanup();
        
        return {
            type: 'Program',
            body: body
        };
    }
    
    // ⭐ МЕТОД ОЧИСТКИ
    cleanup() {
        // Очищаем PositionManager
        PositionManager.clear();
        
        // Опционально: можно добавить логирование
        if (this.debug) {
            console.log('🧹 PositionManager очищен');
        }
    }
    
    // ⭐ ОСТАЛЬНЫЕ МЕТОДЫ (без изменений)
    
    parseTopLevel() {
        this.skipComments();
        const token = this.peek();
        
        if (!token) return null;
        
        // === ФЛАГИ ===
        if (token.type === 'FLAG') {
            this.advance();
            const name = this.expect('IDENTIFIER').value;
            return { type: 'FlagDeclaration', name: name };
        }
        
        // === ПЕРЕМЕННЫЕ ===
        if (token.type === 'VAR' || token.type === 'CONST') {
            const parser = new StatementParser();
            return parser.parseVariable();
        }
        
        // === ФУНКЦИИ (ОБЫЧНЫЕ) ===
        if (token.type === 'FN' && this.peekNext()?.type === 'IDENTIFIER') {
            const parser = new FunctionParser();
            return parser.parseFunction();
        }
        
        // === ФУНКЦИИ (СТРЕЛОЧНЫЕ) ===
        if (token.type === 'FN') {
            const parser = new ExpressionParser();
            const expr = parser.parse();
            return {
                type: 'ExpressionStatement',
                expression: expr
            };
        }
        
        // === КЛАССЫ ===
        if (token.type === 'CLASS') {
            const parser = new ClassParser();
            return parser.parseClass();
        }
        
        // === УПРАВЛЕНИЕ ===
        if (['IF', 'MATCH', 'WHILE', 'FOR', 'RETURN', 'BREAK', 'PRINT', 'INPUT'].includes(token.type)) {
            const parser = new ControlParser();
            return parser.parseControl();
        }
        
        // === ВЫРАЖЕНИЕ ===
        const parser = new ExpressionParser();
        const expr = parser.parse();
        return {
            type: 'ExpressionStatement',
            expression: expr
        };
    }
}


// test_functions.js — Тестирование всех функций

// ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========

function initParser(code) {
    const lexer = new KernelScriptLexer(code);
    const tokens = lexer.tokenize();
    PositionManager.init(tokens);
    return new StatementParser();
}

function runTest(name, code, expectedType, expectedName = null) {
    console.log(`\n📝 Тест: "${name}"`);
    console.log(`  Код: ${code}`);
    console.log(`  Ожидается: ${expectedType}`);
    
    try {
        const parser = initParser(code);
        const result = parser.parseStatement();
        
        const success = result?.type === expectedType;
        console.log(`  ✅ Результат: ${result?.type || 'null'} (${success ? 'OK' : 'FAIL'})`);
        
        if (result && expectedName !== null) {
            const nameMatch = result.name === expectedName;
            console.log(`  📛 Имя: ${result.name} (${nameMatch ? '✅' : '❌'})`);
        }
        
        if (result) {
            console.log(`  📦 AST:`, JSON.stringify(result, null, 2));
        }
        return result;
    } catch (error) {
        console.log(`  ❌ Ошибка: ${error.message}`);
        return null;
    } finally {
        PositionManager.clear();
    }
}

function runProgramTest(name, code, expectedCount) {
    console.log(`\n📝 Программа: "${name}"`);
    console.log(`  Код:\n${code}`);
    console.log(`  Ожидается утверждений: ${expectedCount}`);
    
    try {
        const parser = initParser(code);
        const result = parser.parseProgram();
        
        const success = result.body.length === expectedCount;
        console.log(`  ✅ Утверждений: ${result.body.length} (${success ? 'OK' : 'FAIL'})`);
        console.log(`  📦 AST:`, JSON.stringify(result, null, 2));
        return result;
    } catch (error) {
        console.log(`  ❌ Ошибка: ${error.message}`);
        return null;
    } finally {
        PositionManager.clear();
    }
}

// ========== ТЕСТЫ ==========

console.log('========================================');
console.log('🧪 ТЕСТИРОВАНИЕ ФУНКЦИЙ');
console.log('========================================');

// ===== 1. ОБЫЧНЫЕ ФУНКЦИИ =====

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('📌 1. ОБЫЧНЫЕ ФУНКЦИИ');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

runTest(
    'Функция без параметров',
    'fn empty() { }',
    'FunctionDeclaration',
    'empty'
);

runTest(
    'Функция с одним параметром',
    'fn greet(name: string) { print("Hello " + name) }',
    'FunctionDeclaration',
    'greet'
);

runTest(
    'Функция с двумя параметрами и возвратом',
    'fn add(a: int, b: int) -> int { return a + b }',
    'FunctionDeclaration',
    'add'
);

runTest(
    'Функция с дефолтным значением',
    'fn max(a: int, b: int = 10) -> int { return a > b ? a : b }',
    'FunctionDeclaration',
    'max'
);

runTest(
    'Функция с rest-параметром',
    'fn sum(...args: array) -> int { return args[0] + args[1] }',
    'FunctionDeclaration',
    'sum'
);
/*
runTest(
    'Функция с деструктуризацией объекта',
    'fn({ name, age }: object) -> string { return name }',
    'FunctionDeclaration',
    null
);*/

// ===== 2. СТРЕЛОЧНЫЕ ФУНКЦИИ =====

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('📌 2. СТРЕЛОЧНЫЕ ФУНКЦИИ');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

// Стрелочные функции парсятся через ExpressionParser
function runArrowTest(name, code, expectedType) {
    console.log(`\n📝 Тест: "${name}"`);
    console.log(`  Код: ${code}`);
    console.log(`  Ожидается: ${expectedType}`);
    
    try {
        const lexer = new KernelScriptLexer(code);
        const tokens = lexer.tokenize();
        PositionManager.init(tokens);
        
        const parser = new ExpressionParser();
        const result = parser.parse();
        
        const success = result?.type === expectedType;
        console.log(`  ✅ Результат: ${result?.type || 'null'} (${success ? 'OK' : 'FAIL'})`);
        console.log(`  📦 AST:`, JSON.stringify(result, null, 2));
        return result;
    } catch (error) {
        console.log(`  ❌ Ошибка: ${error.message}`);
        return null;
    } finally {
        PositionManager.clear();
    }
}

runArrowTest(
    'Стрелочная функция без параметров',
    'fn() => { return 42 }',
    'FunctionDeclaration'
);

runArrowTest(
    'Стрелочная функция с параметрами',
    'fn(a: int, b: int) => { return a + b }',
    'FunctionDeclaration'
);

runArrowTest(
    'Стрелочная функция с типом возврата',
    'fn(a: int, b: int) -> int => { return a + b }',
    'FunctionDeclaration'
);

runArrowTest(
    'Стрелочная функция с переменной внутри',
    'fn(a: int) => { var x: int = a; return x }',
    'FunctionDeclaration'
);

// ===== 3. ПРОГРАММЫ С ФУНКЦИЯМИ =====

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('📌 3. ПРОГРАММЫ С ФУНКЦИЯМИ');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

runProgramTest(
    'Флаг + функция',
    `
flag Console
fn greet(name: string) { print("Hello " + name) }
    `,
    2
);

runProgramTest(
    'Две функции',
    `
fn add(a: int, b: int) -> int { return a + b }
fn sub(a: int, b: int) -> int { return a - b }
    `,
    2
);

runProgramTest(
    'Функция + переменная',
    `
var x: int = 10
fn double(a: int) -> int { return a * 2 }
    `,
    2
);

runProgramTest(
    'Стрелочная функция в переменной',
    `
var add = fn(a: int, b: int) => { return a + b }
var result: int = add(10, 20)
    `,
    2
);

// ===== 4. СЛОЖНЫЕ КОНСТРУКЦИИ =====

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('📌 4. СЛОЖНЫЕ КОНСТРУКЦИИ');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

runTest(
    'Функция с вложенным блоком',
    'fn outer() { fn inner() { return 42 } }',
    'FunctionDeclaration',
    'outer'
);

runTest(
    'Функция с массивом',
    'fn first(arr: array) -> any { return arr[0] }',
    'FunctionDeclaration',
    'first'
);

runTest(
    'Функция с объектом',
    'fn get(obj: object) -> string { return obj.name }',
    'FunctionDeclaration',
    'get'
);

runTest(
    'Функция с тернарным оператором',
    'fn abs(x: int) -> int { return x < 0 ? -x : x }',
    'FunctionDeclaration',
    'abs'
);

// ===== 5. ОШИБКИ =====

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('📌 5. ОШИБОЧНЫЕ КОНСТРУКЦИИ');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

function runErrorTest(name, code, expectedError) {
    console.log(`\n📝 Тест: "${name}"`);
    console.log(`  Код: ${code}`);
    console.log(`  Ожидается ошибка: ${expectedError}`);
    
    try {
        const parser = initParser(code);
        const result = parser.parseStatement();
        console.log(`  ❌ Ошибка НЕ произошла! Результат: ${result?.type}`);
        return null;
    } catch (error) {
        const success = error.message.includes(expectedError);
        console.log(`  ✅ Ошибка: ${error.message} (${success ? 'OK' : 'FAIL'})`);
        return error;
    } finally {
        PositionManager.clear();
    }
}

runErrorTest(
    'Функция без имени',
    'fn() { return 42 }',
    'Ожидался'
);

runErrorTest(
    'Функция без тела',
    'fn test()',
    'Ожидался'
);

runErrorTest(
    'Функция с неправильным типом',
    'fn test() -> { return 42 }',
    'Ожидался'
);

// ===== ИТОГ =====

console.log('\n========================================');
console.log('✅ ТЕСТИРОВАНИЕ ЗАВЕРШЕНО');
console.log('========================================');
