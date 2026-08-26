// 1_Base.js — ФУНДАМЕНТ ИНТЕРПРЕТАТОРА

// ========== МЕНЕДЖЕР СОСТОЯНИЯ ИНТЕРПРЕТАЦИИ ==========

class InterpreterState {
    // ⭐ СТАТИЧЕСКИЕ ПОЛЯ (общие для всех)
    static environment = null;      // Текущее окружение
    static callStack = [];         // Стек вызовов
    static debug = false;          // Режим отладки
    static stepCounter = 0;        // Счётчик шагов
    static returnValue = null;     // Возвращаемое значение
    static breakFlag = false;      // Флаг break
    static currentThis = null;     // Текущий this
    static currentSuper = null;    // Текущий super
    static flags = new Set();      // Активные флаги
    static result = null;          // Результат выполнения программы
    
    // ⭐ ИНИЦИАЛИЗАЦИЯ
    static init(debug = false) {
        InterpreterState.clear();
        InterpreterState.debug = debug;
        //InterpreterState.environment = new Environment();
    }
    
    // ⭐ ОЧИСТКА
    static clear() {
        InterpreterState.environment = null;
        InterpreterState.callStack = [];
		InterpreterState.debug = false;
        InterpreterState.stepCounter = 0;
        InterpreterState.returnValue = null;
        InterpreterState.breakFlag = false;
        InterpreterState.currentThis = null;
        InterpreterState.currentSuper = null;
        InterpreterState.flags = new Set();
        InterpreterState.result = null;
    }
    
    // ⭐ УПРАВЛЕНИЕ ОКРУЖЕНИЕМ
    static get env() { return InterpreterState.environment; }
    static set env(value) { InterpreterState.environment = value; }
    
    // ⭐ УПРАВЛЕНИЕ СТЕКОМ
    static pushCall(frame) {
        InterpreterState.callStack.push(frame);
    }
    static popCall() {
        return InterpreterState.callStack.pop();
    }
    static get currentCall() {
        return InterpreterState.callStack[InterpreterState.callStack.length - 1] || null;
    }
    static get callDepth() {
        return InterpreterState.callStack.length;
    }
    
    // ⭐ УПРАВЛЕНИЕ ВОЗВРАТОМ
    static setReturn(value) {
        InterpreterState.returnValue = value;
    }
    static getReturn() {
        return InterpreterState.returnValue;
    }
    static clearReturn() {
        InterpreterState.returnValue = null;
    }
    static hasReturn() {
        return InterpreterState.returnValue !== null;
    }
    
    // ⭐ УПРАВЛЕНИЕ BREAK
    static setBreak() {
        InterpreterState.breakFlag = true;
    }
    static clearBreak() {
        InterpreterState.breakFlag = false;
    }
    static isBreak() {
        return InterpreterState.breakFlag;
    }
    
    // ⭐ УПРАВЛЕНИЕ THIS/SUPER
    static setThis(value) {
        InterpreterState.currentThis = value;
    }
    static getThis() {
        return InterpreterState.currentThis;
    }
    static setSuper(value) {
        InterpreterState.currentSuper = value;
    }
    static getSuper() {
        return InterpreterState.currentSuper;
    }
    
    // ⭐ УПРАВЛЕНИЕ РЕЗУЛЬТАТОМ
    static setResult(value) {
        InterpreterState.result = value;
    }
    static getResult() {
        return InterpreterState.result;
    }
    
    // ⭐ ФЛАГИ
    static addFlag(name) {
        InterpreterState.flags.add(name);
        InterpreterState.log(`🏴 Флаг добавлен: ${name}`);
    }
    static hasFlag(name) {
        return InterpreterState.flags.has(name);
    }
    static removeFlag(name) {
        InterpreterState.flags.delete(name);
        InterpreterState.log(`🏴 Флаг удалён: ${name}`);
    }
    static getFlags() {
        return [...InterpreterState.flags];
    }
    
    // ⭐ ОТЛАДКА
    static log(message, data = null) {
        if (!InterpreterState.debug) return;
        InterpreterState.stepCounter++;
        const prefix = `[${String(InterpreterState.stepCounter).padStart(4, '0')}]`;
        const indent = '  '.repeat(InterpreterState.callDepth);
        const fullMessage = `${prefix}${indent ? ' ' + indent : ''} ${message}`;
        
        if (data !== null && data !== undefined) {
            console.log(fullMessage, data);
        } else {
            console.log(fullMessage);
        }
    }
    
    static logError(message, error = null) {
        if (!InterpreterState.debug) return;
        console.error(`❌ ${message}`, error || '');
    }
    
    static logScope() {
        if (!InterpreterState.debug) return;
        if (InterpreterState.environment) {
            InterpreterState.log(`📦 Текущая область:`, InterpreterState.environment.getAll());
        }
    }
    
    // ⭐ СТАТИСТИКА
    static getStats() {
        return {
            callDepth: InterpreterState.callDepth,
            stepCounter: InterpreterState.stepCounter,
            hasReturn: InterpreterState.hasReturn(),
            isBreak: InterpreterState.isBreak(),
            flags: InterpreterState.getFlags(),
            environment: InterpreterState.environment ? 'initialized' : 'null',
            currentThis: InterpreterState.currentThis !== null ? 'exists' : 'null'
        };
    }
}

// ========== БАЗОВЫЙ КЛАСС ДЛЯ ВСЕХ МОДУЛЕЙ ==========

class BaseInterpreter {
    // Проксируем все методы к InterpreterState
    
    get env() { return InterpreterState.env; }
    set env(value) { InterpreterState.env = value; }
    
    get flags() { return InterpreterState.flags; }
    
    get debug() { return InterpreterState.debug; }
    set debug(value) { InterpreterState.debug = value; }
    
    get callStack() { return InterpreterState.callStack; }
    get callDepth() { return InterpreterState.callDepth; }
    
    log(message, data = null) { InterpreterState.log(message, data); }
    logError(message, error = null) { InterpreterState.logError(message, error); }
    logScope() { InterpreterState.logScope(); }
    
    pushCall(frame) { InterpreterState.pushCall(frame); }
    popCall() { return InterpreterState.popCall(); }
    get currentCall() { return InterpreterState.currentCall; }
    
    setReturn(value) { InterpreterState.setReturn(value); }
    getReturn() { return InterpreterState.getReturn(); }
    clearReturn() { InterpreterState.clearReturn(); }
    hasReturn() { return InterpreterState.hasReturn(); }
    
    setBreak() { InterpreterState.setBreak(); }
    clearBreak() { InterpreterState.clearBreak(); }
    isBreak() { return InterpreterState.isBreak(); }
    
    setThis(value) { InterpreterState.setThis(value); }
    getThis() { return InterpreterState.getThis(); }
    setSuper(value) { InterpreterState.setSuper(value); }
    getSuper() { return InterpreterState.getSuper(); }
    
    setResult(value) { InterpreterState.setResult(value); }
    getResult() { return InterpreterState.getResult(); }
    
    addFlag(name) { InterpreterState.addFlag(name); }
    hasFlag(name) { return InterpreterState.hasFlag(name); }
    removeFlag(name) { InterpreterState.removeFlag(name); }
    getFlags() { return InterpreterState.getFlags(); }
    
    getStats() { return InterpreterState.getStats(); }
    
    // Вспомогательные методы
    formatValue(value) {
        if (value === null) return 'null';
        if (typeof value === 'string') return `"${value}"`;
        if (typeof value === 'object') {
			try {
				return JSON.stringify(value);
			} catch (e) {
				return String(value);
			}
		}
        return String(value);
    }
    
    isTruthy(value) {
        if (value === null || value + '' === 'NaN') return false;
        if (typeof value === 'boolean') return value;
        if (typeof value === 'number') return value !== 0;
        if (typeof value === 'string') return value.length > 0;
        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === 'object') return Object.keys(value).length > 0;
        return true;
    }
    
    isEqual(a, b) {
        if (a === b) return true;
        if (typeof a === 'number' && typeof b === 'number' && isNaN(a) && isNaN(b)) return true;
        if (typeof a === 'object' && typeof b === 'object') {
			try {
				return JSON.stringify(a) === JSON.stringify(b);
			} catch (e) {
				return false;
			}
        }
        return false;
    }
}
