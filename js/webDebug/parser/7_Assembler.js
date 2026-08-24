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


// Тестирование классов
function testClass(code, expectedType) {
    console.log(`\n📝 Тест: "${code}"`);
    console.log(`  Ожидается: ${expectedType}`);
    
    try {
        const lexer = new KernelScriptLexer(code);
        const tokens = lexer.tokenize();
        PositionManager.init(tokens);
        
        const parser = new ClassParser();
        const result = parser.parseClass();
        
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

console.log('=== ТЕСТЫ ClassParser ===\n');

testClass(
    'class Animal { }',
    'ClassDeclaration'
);

testClass(
    'class Animal { name: string }',
    'ClassDeclaration'
);

testClass(
    'class Animal { name: string = "Unknown" }',
    'ClassDeclaration'
);

testClass(
    'class Animal { static PI: float = 3.14 }',
    'ClassDeclaration'
);

testClass(
    'class Animal { init(name: string) { this.name = name } }',
    'ClassDeclaration'
);

testClass(
    'class Dog extends Animal { init(name: string) { super(name) } }',
    'ClassDeclaration'
);

testClass(
    'class Animal { private secret: int = 1234 }',
    'ClassDeclaration'
);

console.log('\n=== ТЕСТЫ ЗАВЕРШЕНЫ ===');
