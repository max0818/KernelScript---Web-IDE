// Interpreter.js — ГЛАВНЫЙ МОДУЛЬ ИНТЕРПРЕТАТОРА

class KSInterpreter extends BaseInterpreter {
    constructor(ast, debug = false) {
        super();
        
        this.ast = ast;
        
        // ⭐ ИНИЦИАЛИЗИРУЕМ СОСТОЯНИЕ
        InterpreterState.init(debug);
        
        // ⭐ СОЗДАЁМ МОДУЛИ (будут добавлены позже)
        // Сейчас только заглушки
        this.environment = null;  // Будет создан в 2_Environment.js
        this.typeSystem = null;   // Будет создан в 3_Types.js
        this.flagManager = null;  // Будет создан в 8_Flags.js
        this.debugger = null;     // Будет создан в 10_Debug.js
        
        this.expressionExecutor = null;  // Будет создан в 4_Expressions.js
        this.statementExecutor = null;   // Будет создан в 5_Statements.js
        this.functionExecutor = null;    // Будет создан в 6_Functions.js
        this.classExecutor = null;       // Будет создан в 7_Classes.js
        
        this.log('🏗️ Интерпретатор создан');
        this.log(`📄 AST содержит ${this.ast.body?.length || 0} утверждений`);
    }
    
    // ========== ГЛАВНЫЙ МЕТОД ==========
    execute() {
        this.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        this.log('🚀 ЗАПУСК ИНТЕРПРЕТАТОРА');
        this.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        
        try {
            // Проверяем, что все модули инициализированы
            this.initializeModules();
            
            // Выполняем программу
            this.log(`📄 Выполнение программы с ${this.ast.body?.length || 0} утверждениями`);
            
            if (this.statementExecutor) {
                for (const stmt of this.ast.body) {
                    this.log(`📌 Выполнение утверждения: ${stmt.type}`);
                    this.statementExecutor.execute(stmt);
                    
                    // Проверяем, не было ли return на верхнем уровне
                    if (this.hasReturn()) {
                        this.log(`↩️ Return на верхнем уровне: ${this.formatValue(this.getReturn())}`);
                        break;
                    }
                }
            } else {
                this.logError('StatementExecutor не инициализирован!');
                throw new Error('StatementExecutor не инициализирован');
            }
            
            // Сохраняем результат
            const result = this.getReturn();
            this.setResult(result);
            
            this.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
            this.log(`✅ ПРОГРАММА ЗАВЕРШЕНА`);
            if (result !== null && result !== undefined) {
                this.log(`📊 Результат: ${this.formatValue(result)}`);
            }
            this.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
            
            return result;
            
        } catch (error) {
            this.logError('Ошибка выполнения:', error);
            throw error;
        } finally {
            // Очищаем состояние после выполнения
            this.cleanup();
        }
    }
    
    // ========== ИНИЦИАЛИЗАЦИЯ МОДУЛЕЙ ==========
    initializeModules() {
        this.log('🔧 Инициализация модулей...');
        
        // ⭐ Создаём окружение
        if (typeof Environment !== 'undefined') {
            this.environment = new Environment();
            InterpreterState.env = this.environment;
            this.log('  ✅ Environment создан');
        } else {
            this.log('  ⚠️ Environment не найден (будет создан позже)');
        }
        
        // ⭐ Создаём менеджер флагов
        if (typeof FlagManager !== 'undefined') {
            this.flagManager = new FlagManager();
            this.log('  ✅ FlagManager создан');
        } else {
            this.log('  ⚠️ FlagManager не найден (будет создан позже)');
        }
        
        // ⭐ Создаём систему типов
        if (typeof TypeSystem !== 'undefined') {
            this.typeSystem = new TypeSystem();
            this.log('  ✅ TypeSystem создан');
        } else {
            this.log('  ⚠️ TypeSystem не найден (будет создан позже)');
        }
        
        // ⭐ Создаём отладчик
        if (typeof Debugger !== 'undefined') {
            this.debugger = new Debugger(this.debug);
            this.log('  ✅ Debugger создан');
        } else {
            this.log('  ⚠️ Debugger не найден (будет создан позже)');
        }
        
        // ⭐ Создаём исполнители
        if (typeof ExpressionExecutor !== 'undefined') {
            this.expressionExecutor = new ExpressionExecutor();
            this.log('  ✅ ExpressionExecutor создан');
        } else {
            this.log('  ⚠️ ExpressionExecutor не найден (будет создан позже)');
        }
        
        if (typeof StatementExecutor !== 'undefined') {
            this.statementExecutor = new StatementExecutor();
            this.log('  ✅ StatementExecutor создан');
        } else {
            this.log('  ⚠️ StatementExecutor не найден (будет создан позже)');
        }
        
        if (typeof FunctionExecutor !== 'undefined') {
            this.functionExecutor = new FunctionExecutor();
            this.log('  ✅ FunctionExecutor создан');
        } else {
            this.log('  ⚠️ FunctionExecutor не найден (будет создан позже)');
        }
        
        if (typeof ClassExecutor !== 'undefined') {
            this.classExecutor = new ClassExecutor();
            this.log('  ✅ ClassExecutor создан');
        } else {
            this.log('  ⚠️ ClassExecutor не найден (будет создан позже)');
        }
        
        this.log('🔧 Инициализация модулей завершена');
    }
    
    // ========== ОЧИСТКА ==========
    cleanup() {
        this.log('🧹 Очистка состояния интерпретатора...');
        InterpreterState.clear();
        this.log('✅ Очистка завершена');
    }
    
    // ========== ВСПОМОГАТЕЛЬНЫЕ МЕТОДЫ ==========
    
    // Проверка, инициализирован ли интерпретатор
    isReady() {
        return this.statementExecutor !== null && 
               this.expressionExecutor !== null &&
               this.environment !== null;
    }
    
    // Получить текущее состояние (для отладки)
    getState() {
        return {
            ...this.getStats(),
            ast: this.ast ? `Program(${this.ast.body?.length || 0} stmts)` : null,
            ready: this.isReady()
        };
    }
}


// test_6_Functions.js — Тестирование выполнения функций

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('🧪 ТЕСТИРОВАНИЕ 6_Functions.js');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

// ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========

function test(name, fn) {
    console.log(`\n📝 Тест: "${name}"`);
    try {
        fn();
        console.log(`  ✅ ПРОЙДЕН`);
    } catch (error) {
        console.log(`  ❌ ПРОВАЛЕН: ${error.message}`);
        if (error.stack) console.log(error.stack);
    }
}

function assert(condition, message) {
    if (!condition) throw new Error(message || 'Утверждение не выполнено');
}

function assertEqual(actual, expected, message) {
    if (actual !== expected) {
        throw new Error(`${message || ''} Ожидалось: ${expected}, получено: ${actual}`);
    }
}

// ========== ПОДГОТОВКА ==========

function createTestEnv() {
    InterpreterState.clear();
    InterpreterState.init(true);
    const env = new Environment();
    InterpreterState.env = env;
    return env;
}

function createExecutor() {
    return new FunctionExecutor();
}

test('Массив с одинаковыми типами', () => {
    const arr = [1, 2, 3];
    const type = TypeSystem.getArrayType(arr);
    assertEqual(type, 'int', 'Тип массива [1,2,3] → int');
});

test('Массив с разными типами', () => {
    const arr = [1, 'two', 3];
    const type = TypeSystem.getArrayType(arr);
    assertEqual(type, 'any', 'Тип массива [1,"two",3] → any');
});

test('Пустой массив', () => {
    const arr = [];
    const type = TypeSystem.getArrayType(arr);
    assertEqual(type, 'any', 'Тип пустого массива → any');
});

test('Проверка типа массива', () => {
    const arr = [1, 2, 3];
    assert(TypeSystem.checkArrayType(arr, 'int'), 'Массив int → OK');
    try {
        TypeSystem.checkArrayType(arr, 'string');
        assert(false, 'Должна быть ошибка');
    } catch (error) {
        assert(error.message.includes('ожидался'), 'Ошибка о типе');
    }
});
