// Lexer by DeepSeek
class KernelScriptLexer {
    constructor(code) {
        this.code = code;
        this.position = 0;
        this.tokens = [];
        this.currentChar = code[0] || null;
        this.line = 1;
        this.column = 1;
    }

    // Основной метод токенизации
    tokenize() {
        while (this.currentChar !== null) {
            // Пропускаем пробелы и табуляцию
            if (this.isWhitespace(this.currentChar)) {
                this.advance();
                continue;
            }

            // Обработка комментариев
            if (this.currentChar === '#') {
                this.handleComment();
                continue;
            }

            if (this.currentChar === '/' && this.peek() === '*') {
                this.handleMultiLineComment();
                continue;
            }

            // Обработка чисел
            if (this.isDigit(this.currentChar) || (this.currentChar === '.' && this.isDigit(this.peek()))) {
                this.handleNumber();
                continue;
            }

            // Обработка строк
            if (this.currentChar === '"' || this.currentChar === "'") {
                this.handleString();
                continue;
            }

            // Обработка идентификаторов и ключевых слов
            if (this.isLetter(this.currentChar) || this.currentChar === '_') {
                this.handleIdentifier();
                continue;
            }

            // Обработка операторов и символов
            this.handleOperator();
        }

        // Добавляем токен EOF
        this.tokens.push({
            type: 'EOF',
            value: 'EOF',
            line: this.line,
            column: this.column
        });

        return this.tokens;
    }

    // Вспомогательные методы
    advance() {
        if (this.currentChar === '\n') {
            this.line++;
            this.column = 0;
        }
        this.position++;
        this.currentChar = this.position < this.code.length ? this.code[this.position] : null;
        this.column++;
    }

    peek() {
        return this.position + 1 < this.code.length ? this.code[this.position + 1] : null;
    }

    isWhitespace(char) {
        return char === ' ' || char === '\t' || char === '\n' || char === '\r';
    }

    isDigit(char) {
        return char >= '0' && char <= '9';
    }

    isLetter(char) {
        return (char >= 'a' && char <= 'z') || (char >= 'A' && char <= 'Z');
    }

    // Обработка комментариев
    handleComment() {
        const startLine = this.line;
        const startColumn = this.column;
        let value = '#';

        this.advance(); // пропускаем #
        
        while (this.currentChar !== null && this.currentChar !== '\n') {
            value += this.currentChar;
            this.advance();
        }

        this.tokens.push({
            type: 'COMMENT',
            value: value.trim(),
            line: startLine,
            column: startColumn
        });
    }

    handleMultiLineComment() {
        const startLine = this.line;
        const startColumn = this.column;
        let value = '/*';

        this.advance(); // пропускаем /
        this.advance(); // пропускаем *

        while (this.currentChar !== null) {
            if (this.currentChar === '*' && this.peek() === '/') {
                value += '*/';
                this.advance();
                this.advance();
                break;
            }
            value += this.currentChar;
            this.advance();
        }

        this.tokens.push({
            type: 'COMMENT',
            value: value,
            line: startLine,
            column: startColumn
        });
    }

    // Обработка чисел
    handleNumber() {
        const startLine = this.line;
        const startColumn = this.column;
        let value = '';
        let isFloat = false;

        while (this.currentChar !== null && (this.isDigit(this.currentChar) || this.currentChar === '.')) {
            if (this.currentChar === '.') {
                if (isFloat) break; // второй точки быть не должно
                isFloat = true;
            }
            value += this.currentChar;
            this.advance();
        }

        this.tokens.push({
            type: isFloat ? 'FLOAT' : 'INTEGER',
            value: isFloat ? parseFloat(value) : parseInt(value, 10),
            raw: value,
            line: startLine,
            column: startColumn
        });
    }

    // Обработка строк
    handleString() {
        const startLine = this.line;
        const startColumn = this.column;
        const quote = this.currentChar;
        let value = '';

        this.advance(); // пропускаем кавычку

        while (this.currentChar !== null && this.currentChar !== quote) {
            if (this.currentChar === '\\') {
                // Обработка экранирования
                this.advance();
                switch (this.currentChar) {
                    case 'n': value += '\n'; break;
                    case 't': value += '\t'; break;
                    case 'r': value += '\r'; break;
                    case '"': value += '"'; break;
                    case "'": value += "'"; break;
                    case '\\': value += '\\'; break;
                    default: value += this.currentChar;
                }
                this.advance();
            } else {
                value += this.currentChar;
                this.advance();
            }
        }

        if (this.currentChar === quote) {
            this.advance(); // пропускаем закрывающую кавычку
        }

        this.tokens.push({
            type: 'STRING',
            value: value,
            line: startLine,
            column: startColumn
        });
    }

    // Обработка идентификаторов и ключевых слов
    handleIdentifier() {
        const startLine = this.line;
        const startColumn = this.column;
        let value = '';

        while (this.currentChar !== null && (this.isLetter(this.currentChar) || this.isDigit(this.currentChar) || this.currentChar === '_')) {
            value += this.currentChar;
            this.advance();
        }

        // Определяем тип токена
        const keywords = {
            'var': 'VAR',
            'const': 'CONST',
            'fn': 'FN',
            'return': 'RETURN',
            'if': 'IF',
            'elif': 'ELIF',
            'else': 'ELSE',
            'match': 'MATCH',
            'case': 'CASE',
            'while': 'WHILE',
            'break': 'BREAK',
            'class': 'CLASS',
            'extends': 'EXTENDS',
            'init': 'INIT',
            'super': 'SUPER',
            'static': 'STATIC',
            'private': 'PRIVATE',
            'this': 'THIS',
            'true': 'BOOLEAN',
            'false': 'BOOLEAN',
            'null': 'NULL',
            'NaN': 'NAN',
            'Infinity': 'INFINITY',
            'flag': 'FLAG',
            'and': 'AND',
            'or': 'OR',
            'not': 'NOT'
        };

        const type = keywords[value] || 'IDENTIFIER';
        
        // Для булевых значений сохраняем их как значения
        let tokenValue = value;
        if (type === 'BOOLEAN') {
            tokenValue = value === 'true';
        } else if (type === 'NULL') {
            tokenValue = null;
        } else if (type === 'NAN') {
            tokenValue = NaN;
        } else if (type === 'INFINITY') {
            tokenValue = Infinity;
        }

        this.tokens.push({
            type: type,
            value: tokenValue,
            raw: value,
            line: startLine,
            column: startColumn
        });
    }

    // Обработка операторов
    handleOperator() {
        const startLine = this.line;
        const startColumn = this.column;
        let value = this.currentChar;
        let type = 'OPERATOR';

        // Двухсимвольные операторы
        const twoCharOperators = {
            '==': 'EQUALS',
            '!=': 'NOT_EQUALS',
            '<=': 'LESS_EQUAL',
            '>=': 'GREATER_EQUAL',
            '&&': 'AND_OP',
            '||': 'OR_OP',
            '++': 'INCREMENT',
            '--': 'DECREMENT',
            '**': 'EXPONENT',
            '<<': 'SHIFT_LEFT',
            '>>': 'SHIFT_RIGHT',
            '->': 'RETURN_ARROW',
            '=>': 'ARROW',
            '...': 'REST',
			'+=': 'PLUS_ASSIGN',
			'-=': 'MINUS_ASSIGN',
			'*=': 'MULTIPLY_ASSIGN',
			'/=': 'DIVIDE_ASSIGN'
        };

        // Проверяем трехсимвольные операторы
        if (this.currentChar === '.' && this.peek() === '.' && this.peekTwo() === '.') {
            value = '...';
            type = 'REST';
            this.advance();
            this.advance();
            this.advance();
            this.tokens.push({
                type: type,
                value: value,
                line: startLine,
                column: startColumn
            });
            return;
        }

        // Проверяем двухсимвольные операторы
        const twoChar = this.currentChar + (this.peek() || '');
        if (twoChar in twoCharOperators) {
            value = twoChar;
            type = twoCharOperators[twoChar];
            this.advance();
            this.advance();
        } else {
            // Односимвольные операторы
            const singleCharOperators = {
                '+': 'PLUS',
                '-': 'MINUS',
                '*': 'MULTIPLY',
                '/': 'DIVIDE',
                '%': 'MODULO',
                '=': 'ASSIGN',
                '<': 'LESS',
                '>': 'GREATER',
                '!': 'NOT_OP',
                '&': 'BITWISE_AND',
                '|': 'BITWISE_OR',
                '(': 'LPAREN',
                ')': 'RPAREN',
                '{': 'LBRACE',
                '}': 'RBRACE',
                '[': 'LBRACKET',
                ']': 'RBRACKET',
                ':': 'COLON',
                ';': 'SEMICOLON',
                ',': 'COMMA',
                '.': 'DOT',
				'?': 'QUESTION'
            };

            type = singleCharOperators[this.currentChar] || 'UNKNOWN';
            this.advance();
        }

        this.tokens.push({
            type: type,
            value: value,
            line: startLine,
            column: startColumn
        });
    }

    peekTwo() {
        return this.position + 2 < this.code.length ? this.code[this.position + 2] : null;
    }
}
