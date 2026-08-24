// 1_Base.js — ФУНДАМЕНТ

// ========== МЕНЕДЖЕР ПОЗИЦИИ (Синглтон) ==========

class PositionManager {
    // ⭐ СТАТИЧЕСКИЕ ПОЛЯ (общие для всех)
    static tokens = [];
    static pos = 0;
    
    // ⭐ ИНИЦИАЛИЗАЦИЯ
    static init(tokens) {
        PositionManager.clear(); // ← сначала очищаем!
        PositionManager.tokens = tokens;
        PositionManager.pos = 0;
    }
    
    // ⭐ ОЧИСТКА (освобождаем память)
    static clear() {
        PositionManager.tokens = [];
        PositionManager.pos = 0;
    }
    
    // ⭐ ПРОВЕРКА, ИНИЦИАЛИЗИРОВАН ЛИ МЕНЕДЖЕР
    static isInitialized() {
        return PositionManager.tokens.length > 0;
    }
    
    // ⭐ СТАТИСТИКА (для отладки)
    static getStats() {
        return {
            totalTokens: PositionManager.tokens.length,
            currentPos: PositionManager.pos,
            remaining: PositionManager.tokens.length - PositionManager.pos
        };
    }
    
    // ========== ОСТАЛЬНЫЕ МЕТОДЫ (без изменений) ==========
    
    static peek() {
        return PositionManager.tokens[PositionManager.pos] || null;
    }
    
    static peekNext() {
        return PositionManager.tokens[PositionManager.pos + 1] || null;
    }
    
    static peekType(type) {
        const token = PositionManager.peek();
        return token ? token.type === type : false;
    }
    
    static peekValue(value) {
        const token = PositionManager.peek();
        return token ? token.value === value : false;
    }
    
    static advance() {
        return PositionManager.tokens[PositionManager.pos++] || null;
    }
    
    static previous() {
        return PositionManager.tokens[PositionManager.pos - 1] || null;
    }
    
    static match(type) {
        if (PositionManager.peekType(type)) {
            return PositionManager.advance();
        }
        return null;
    }
    
    static matchValue(value) {
        if (PositionManager.peekValue(value)) {
            return PositionManager.advance();
        }
        return null;
    }
    
    static expect(type, msg = '') {
        const token = PositionManager.peek();
        if (!token || token.type !== type) {
            const pos = token ? `${token.line}:${token.column}` : 'EOF';
            throw new Error(msg || `Ожидался '${type}', получен '${token?.type || 'EOF'}' в ${pos}`);
        }
        return PositionManager.advance();
    }
    
    static expectValue(value, msg = '') {
        const token = PositionManager.peek();
        if (!token || token.value !== value) {
            const pos = token ? `${token.line}:${token.column}` : 'EOF';
            throw new Error(msg || `Ожидалось '${value}', получено '${token?.value || 'EOF'}' в ${pos}`);
        }
        return PositionManager.advance();
    }
    
    static skipComments() {
        while (PositionManager.peekType('COMMENT')) {
            PositionManager.advance();
        }
    }
    
    static isEnd() {
        return PositionManager.peekType('EOF');
    }
    
    static getPosition() {
        const token = PositionManager.peek();
        return token ? { line: token.line, column: token.column } : { line: '?', column: '?' };
    }
    
    static error(msg) {
        const pos = PositionManager.getPosition();
        throw new Error(`[${pos.line}:${pos.column}] ${msg}`);
    }
    
    static saveState() {
        return PositionManager.pos;
    }
    
    static restoreState(pos) {
        PositionManager.pos = pos;
    }
    
    // ⭐ ДОПОЛНИТЕЛЬНО: для удобства
    static get currentToken() {
        return PositionManager.peek();
    }
    
    static get nextToken() {
        return PositionManager.peekNext();
    }
    
    static get isAtEnd() {
        return PositionManager.isEnd();
    }
}

// ========== БАЗОВЫЙ ПАРСЕР ==========

class BaseParser {
    get pos() { return PositionManager.pos; }
    set pos(value) { PositionManager.pos = value; }
    get tokens() { return PositionManager.tokens; }
    
    peek() { return PositionManager.peek(); }
    peekNext() { return PositionManager.peekNext(); }
    peekType(type) { return PositionManager.peekType(type); }
    peekValue(value) { return PositionManager.peekValue(value); }
    advance() { return PositionManager.advance(); }
    previous() { return PositionManager.previous(); }
    match(type) { return PositionManager.match(type); }
    matchValue(value) { return PositionManager.matchValue(value); }
    expect(type, msg) { return PositionManager.expect(type, msg); }
    expectValue(value, msg) { return PositionManager.expectValue(value, msg); }
    skipComments() { return PositionManager.skipComments(); }
    isEnd() { return PositionManager.isEnd(); }
    getPosition() { return PositionManager.getPosition(); }
    error(msg) { return PositionManager.error(msg); }
    saveState() { return PositionManager.saveState(); }
    restoreState(pos) { return PositionManager.restoreState(pos); }
}
