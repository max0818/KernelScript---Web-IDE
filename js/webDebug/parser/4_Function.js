// 4_Function.js — Парсинг функций (независимый модуль)
// Использует PositionManager, ExpressionParser и StatementParser

class FunctionParser extends BaseParser {
    constructor() {
        super();
        this.expressionParser = new ExpressionParser();
        this.statementParser = new StatementParser();
    }

    // ========== ОБЫЧНАЯ ФУНКЦИЯ ==========
    parseFunction() {
        this.expect('FN');
        const name = this.expect('IDENTIFIER').value;

        this.expect('LPAREN');
        const { params, restParam, useObjectParams } = this.parseParams();
        this.expect('RPAREN');

        // Опциональный тип возврата: -> int
        let returnType = 'any';
        if (this.match('RETURN_ARROW')) {
            returnType = this.expect('IDENTIFIER').value;
        }

        // Тело функции — блок
        const body = this.parseBlock();

        return {
            type: 'FunctionDeclaration',
            name: name,
            params: params,
            restParam: restParam,
            useObjectParams: useObjectParams,
            returnType: returnType,
            body: body,
            isArrow: false
        };
    }

    // ========== ПАРСИНГ ПАРАМЕТРОВ ==========
    parseParams() {
        const params = [];
        let restParam = null;
        let useObjectParams = false;

        // Деструктуризация объекта: fn({ name, age }: object) -> ...
        if (this.peekType('LBRACE')) {
            useObjectParams = true;
            this.advance();
        }

        if (this.peekType('RPAREN') || this.peekType('RBRACE')) {
            if (useObjectParams) {
                this.expect('RBRACE');
            }
            return { params, restParam, useObjectParams };
        }

        while (true) {
            this.skipComments();

            // Rest-параметр: ...args
            if (this.match('REST')) {
                const name = this.expect('IDENTIFIER').value;
                let type = 'any';
                if (this.match('COLON')) {
                    type = this.expect('IDENTIFIER').value;
                }
                restParam = { name, type };
                
                // Проверяем, что после rest ничего нет
                if (this.peek().type !== 'RPAREN') {
                    this.error('После rest-параметра не может быть других параметров');
                }
                break;
            }

            // Обычный параметр
            const name = this.expect('IDENTIFIER').value;
			let type = 'any';
			let arrayElementType = null;  // ← ДЛЯ МАССИВОВ
			let defaultValue = null;

			if (this.match('COLON')) {
				// ⭐ ПРОВЕРЯЕМ НА array<type>
				if (this.peekValue('array')) {
					this.advance();
					this.expect('LESS');
					arrayElementType = this.expect('IDENTIFIER').value;
					this.expect('GREATER');
					type = 'array';
				} else {
					type = this.expect('IDENTIFIER').value;
				}
			}

			if (this.match('ASSIGN')) {
				defaultValue = this.expressionParser.parse();
			}

			params.push({ 
				name, 
				type, 
				arrayElementType,  // ← НОВОЕ ПОЛЕ
				default: defaultValue 
			});

			if (!this.match('COMMA')) break;
        }

        if (useObjectParams) {
            this.expect('RBRACE');
        }

        return { params, restParam, useObjectParams };
    }

    // ========== ПАРСИНГ БЛОКА ==========
    parseBlock() {
        return this.statementParser.parseBlock();
    }

    // ========== ПРОВЕРКА, ЯВЛЯЕТСЯ ЛИ КОНСТРУКЦИЯ ФУНКЦИЕЙ ==========
    isFunction() {
        const state = this.saveState();
        try {
            this.expect('FN');
            this.expect('IDENTIFIER');
            this.expect('LPAREN');
            this.parseParams();
            this.expect('RPAREN');
            // Может быть -> тип
            if (this.peekType('RETURN_ARROW')) {
                this.advance();
                this.expect('IDENTIFIER');
            }
            const result = this.peekType('LBRACE');
            this.restoreState(state);
            return result;
        } catch (e) {
            this.restoreState(state);
            return false;
        }
    }

    // ========== ПАРСИНГ СТРЕЛОЧНОЙ ФУНКЦИИ (используется в ExpressionParser) ==========
    parseArrowFunction() {
        this.expect('FN');
        this.expect('LPAREN');
        const { params, restParam, useObjectParams } = this.parseParams();
        this.expect('RPAREN');

        // Опциональный тип возврата: -> int
        let returnType = 'any';
        if (this.match('RETURN_ARROW')) {
            returnType = this.expect('IDENTIFIER').value;
        }

        this.expect('ARROW');
        const body = this.parseBlock();

        return {
            type: 'FunctionDeclaration',
            name: null,
            params: params,
            restParam: restParam,
            useObjectParams: useObjectParams,
            returnType: returnType,
            body: body,
            isArrow: true
        };
    }
}
