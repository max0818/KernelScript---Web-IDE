// Базовый класс парсера — фундамент для всех остальных
class BaseParser {
    constructor(tokens) {
        this.tokens = tokens;
        this.pos = 0;
    }

    // ========== ПРОСМОТР ТОКЕНОВ ==========

    // Текущий токен
    peek() {
        return this.tokens[this.pos] || null;
    }

    // Следующий токен (без сдвига)
    peekNext() {
        return this.tokens[this.pos + 1] || null;
    }

    // Проверка типа текущего токена
    peekType(type) {
        const token = this.peek();
        return token ? token.type === type : false;
    }

    // Проверка значения текущего токена
    peekValue(value) {
        const token = this.peek();
        return token ? token.value === value : false;
    }

    // ========== ДВИЖЕНИЕ ПО ТОКЕНАМ ==========

    // Перейти к следующему токену (вернуть текущий)
    advance() {
        return this.tokens[this.pos++] || null;
    }

	// В 1_Base.js, после advance()
	previous() {
		return this.tokens[this.pos - 1] || null;
	}

    // Перейти к следующему (алиас)
    next() {
        return this.advance();
    }

    // ========== ПРОВЕРКИ С ПОТРЕБЛЕНИЕМ ==========

    // Если текущий токен нужного типа — съесть его и вернуть
    match(type) {
        if (this.peekType(type)) {
            return this.advance();
        }
        return null;
    }

    // Если текущий токен нужного значения — съесть его и вернуть
    matchValue(value) {
        if (this.peekValue(value)) {
            return this.advance();
        }
        return null;
    }

    // Ожидать токен определённого типа (если нет — ошибка)
    expect(type, message = '') {
        const token = this.peek();
        if (!token || token.type !== type) {
            const line = token?.line || '?';
            const col = token?.column || '?';
            throw new Error(
                message ||
                `Ожидался '${type}', получен '${token?.type || 'EOF'}' на строке ${line}, колонке ${col}`
            );
        }
        return this.advance();
    }

    // Ожидать токен определённого значения (если нет — ошибка)
    expectValue(value, message = '') {
        const token = this.peek();
        if (!token || token.value !== value) {
            const line = token?.line || '?';
            const col = token?.column || '?';
            throw new Error(
                message ||
                `Ожидалось '${value}', получено '${token?.value || 'EOF'}' на строке ${line}, колонке ${col}`
            );
        }
        return this.advance();
    }

    // ========== ПРОПУСК ==========

    // Пропустить комментарии (и другие ненужные токены)
    skipComments() {
        while (this.peekType('COMMENT')) {
            this.advance();
        }
    }

    // Пропустить комментарии и переносы строк (если они не важны)
    skipWhitespace() {
        while (this.peekType('COMMENT') || this.peekType('NEWLINE')) {
            this.advance();
        }
    }

    // ========== ПОЗИЦИЯ ==========

    // Получить текущую позицию (для ошибок)
    getPosition() {
        const token = this.peek();
        return token
            ? { line: token.line, column: token.column }
            : { line: '?', column: '?' };
    }

    // ========== ОШИБКИ ==========

    // Выбросить ошибку с позицией
    error(message) {
        const pos = this.getPosition();
        throw new Error(`[${pos.line}:${pos.column}] ${message}`);
    }

    // ========== ПРОВЕРКА КОНЦА ==========

    // Проверить, закончились ли токены
    isEnd() {
        return this.peekType('EOF');
    }

    // ========== СОСТОЯНИЕ ==========

    // Сохранить текущую позицию (для отката)
    saveState() {
        return this.pos;
    }

    // Восстановить позицию (откат)
    restoreState(pos) {
        this.pos = pos;
    }

    // ========== УТИЛИТЫ ==========

    // Проверить, является ли токен оператором присвоения
    isAssignmentOperator() {
        const token = this.peek();
        if (!token) return false;
        const ops = ['ASSIGN', 'PLUS_ASSIGN', 'MINUS_ASSIGN', 'MULTIPLY_ASSIGN', 'DIVIDE_ASSIGN'];
        return ops.includes(token.type);
    }

    // Проверить, является ли токен оператором сравнения
    isComparisonOperator() {
        const token = this.peek();
        if (!token) return false;
        const ops = ['EQUALS', 'NOT_EQUALS', 'LESS', 'GREATER', 'LESS_EQUAL', 'GREATER_EQUAL'];
        return ops.includes(token.type);
    }
}
