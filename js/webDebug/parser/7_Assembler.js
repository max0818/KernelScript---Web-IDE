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
        if (['IF', 'MATCH', 'WHILE', 'FOR', 'RETURN', 'BREAK'].includes(token.type)) {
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


// ========== ТЕСТОВЫЙ ЗАПУСК ПАРСЕРА ==========

function testParse(code) {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📝 ИСХОДНЫЙ КОД:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(code);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    try {
        // Создаём парсер
        const assembler = new TokensAssembler(code);
        const ast = assembler.parse();
        
        console.log('✅ ПАРСИНГ УСПЕШЕН!');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('📦 AST:');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(JSON.stringify(ast, null, 2));
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(`📊 Количество утверждений: ${ast.body.length}`);
        
        return ast;
    } catch (error) {
        console.log('❌ ОШИБКА ПАРСИНГА:');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(error.message);
        console.log(error.stack);
        return null;
    }
}

// ========== ЗАПУСК ==========

console.log('🧪 ТЕСТИРОВАНИЕ ПАРСЕРА KERNELSCRIPT');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

// Или введи свой код:
const myCode = `
flag Console # Добавляет print, input, clear
flag Math # Добавляет методы и константы для арифметики
flag Typing # Делает обязательным указание типом

var circleArea: function = fn(r: float) -> float => {
	return Math.PI * r ** 2.7
}

var radius: float = 5.6
var area: float = circleArea(radius)

print("Площадь круга: " + area)
`;

testParse(myCode);
