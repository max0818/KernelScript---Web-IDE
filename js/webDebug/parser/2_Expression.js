// 2_Expression.js — Парсинг выражений
// Независимый модуль, использует только PositionManager

class ExpressionParser extends BaseParser {
    constructor() {
        super();
    }

    // ========== ТОЧКА ВХОДА ==========
    parse() {
        return this.parseAssignment();
    }

    // ========== УРОВЕНЬ 1: ПРИСВОЕНИЕ ==========
    parseAssignment() {
        let left = this.parseLogical();
        
        // Присвоение: =, +=, -=, *=, /=
        if (this.match('ASSIGN') ||
            this.match('PLUS_ASSIGN') ||
            this.match('MINUS_ASSIGN') ||
            this.match('MULTIPLY_ASSIGN') ||
            this.match('DIVIDE_ASSIGN')) {
            const operator = this.previous().value;
            const right = this.parseAssignment();
            return {
                type: 'AssignmentExpression',
                operator: operator,
                left: left,
                right: right
            };
        }
        return left;
    }

    // ========== УРОВЕНЬ 2: ЛОГИЧЕСКИЕ ОПЕРАТОРЫ ==========
    parseLogical() {
        let left = this.parseComparison();
        
        while (this.match('AND') || this.match('OR')) {
            const operator = this.previous().value;
            const right = this.parseComparison();
            left = {
                type: 'BinaryExpression',
                operator: operator,
                left: left,
                right: right
            };
        }
        
        return left;
    }

    // ========== УРОВЕНЬ 3: СРАВНЕНИЕ ==========
    parseComparison() {
        let left = this.parseAdditive();
        
        // ==, !=, <, >, <=, >=
        while (this.match('EQUALS') ||
               this.match('NOT_EQUALS') ||
               this.match('LESS') ||
               this.match('GREATER') ||
               this.match('LESS_EQUAL') ||
               this.match('GREATER_EQUAL')) {
            const operator = this.previous().value;
            const right = this.parseAdditive();
            left = {
                type: 'BinaryExpression',
                operator: operator,
                left: left,
                right: right
            };
        }
        return left;
    }

    // ========== УРОВЕНЬ 4: СЛОЖЕНИЕ/ВЫЧИТАНИЕ ==========
    parseAdditive() {
        let left = this.parseMultiplicative();
        
        // +, -
        while (this.match('PLUS') || this.match('MINUS')) {
            const operator = this.previous().value;
            const right = this.parseMultiplicative();
            left = {
                type: 'BinaryExpression',
                operator: operator,
                left: left,
                right: right
            };
        }
        return left;
    }

    // ========== УРОВЕНЬ 5: УМНОЖЕНИЕ/ДЕЛЕНИЕ ==========
    parseMultiplicative() {
        let left = this.parseUnary();
        
        // *, /, %
        while (this.match('MULTIPLY') ||
               this.match('DIVIDE') ||
               this.match('MODULO')) {
            const operator = this.previous().value;
            const right = this.parseUnary();
            left = {
                type: 'BinaryExpression',
                operator: operator,
                left: left,
                right: right
            };
        }
        return left;
    }

    // ========== УРОВЕНЬ 6: УНАРНЫЕ ОПЕРАТОРЫ ==========
    parseUnary() {
        // -, not, ++, --
        if (this.match('MINUS') ||
            this.match('NOT') ||
            this.match('INCREMENT') ||
            this.match('DECREMENT')) {
            const operator = this.previous().value;
            const operand = this.parseUnary();
            return {
                type: 'UnaryExpression',
                operator: operator,
                operand: operand
            };
        }
        return this.parseExponentiation();
    }

    // ========== УРОВЕНЬ 7: ВОЗВЕДЕНИЕ В СТЕПЕНЬ ==========
    parseExponentiation() {
        let left = this.parsePrimary();
        
        // **
        if (this.match('EXPONENT')) {
            const operator = this.previous().value;
            const right = this.parseExponentiation();
            left = {
                type: 'BinaryExpression',
                operator: operator,
                left: left,
                right: right
            };
        }
        return left;
    }

    // ========== УРОВЕНЬ 8: ПЕРВИЧНЫЕ ВЫРАЖЕНИЯ ==========
    parsePrimary() {
        this.skipComments();
        const token = this.peek();
        
        if (!token) {
            this.error('Неожиданный конец выражения');
        }

        // --- ЛИТЕРАЛЫ ---
        
        // Числа
        if (token.type === 'INTEGER' || token.type === 'FLOAT') {
            this.advance();
            const node = {
                type: 'NumberLiteral',
                value: token.value
            };
            
            // Проверяем тернарный оператор после числа
            if (this.peekType('QUESTION')) {
                return this.parseTernary(node);
            }
            return node;
        }

        // Строки
        if (token.type === 'STRING') {
            this.advance();
            const node = {
                type: 'StringLiteral',
                value: token.value
            };
            
            if (this.peekType('QUESTION')) {
                return this.parseTernary(node);
            }
            return node;
        }

        // Булевы значения
        if (token.type === 'BOOLEAN') {
            this.advance();
            const node = {
                type: 'BooleanLiteral',
                value: token.value
            };
            
            if (this.peekType('QUESTION')) {
                return this.parseTernary(node);
            }
            return node;
        }

        // null, NaN, Infinity
        if (token.type === 'NULL' ||
            token.type === 'NAN' ||
            token.type === 'INFINITY') {
            this.advance();
            const node = {
                type: 'Identifier',
                name: token.raw
            };
            
            if (this.peekType('QUESTION')) {
                return this.parseTernary(node);
            }
            return node;
        }

        // --- КОЛЛЕКЦИИ ---

        // Массив: [1, 2, 3]
        if (token.type === 'LBRACKET') {
            const node = this.parseArray();
            if (this.peekType('QUESTION')) {
                return this.parseTernary(node);
            }
            return node;
        }

        // Объект: { key: value }
        if (token.type === 'LBRACE') {
            // Проверяем, не блок ли это (для стрелочных функций)
            // Если после { идёт не ключ:значение, а выражение — это блок
            if (this.isBlockStart()) {
                return this.parseBlock();
            }
            
            const node = this.parseObject();
            if (this.peekType('QUESTION')) {
                return this.parseTernary(node);
            }
            return node;
        }

        // --- ФУНКЦИИ ---

        // Стрелочная функция: fn(a, b) => { ... }
        if (token.type === 'FN') {
            this.advance(); // съедаем 'fn'
            const node = this.parseArrowFunction();
            if (this.peekType('QUESTION')) {
                return this.parseTernary(node);
            }
            return node;
        }

        // --- ИДЕНТИФИКАТОРЫ ---

        if (token.type === 'IDENTIFIER') {
            this.advance();
            const name = token.value;

            // new ClassName()
            if (name === 'new') {
                const node = this.parseNew();
                if (this.peekType('QUESTION')) {
                    return this.parseTernary(node);
                }
                return node;
            }

            // Вызов функции: name()
            if (this.peekType('LPAREN')) {
                const node = this.parseCall(name);
                if (this.peekType('QUESTION')) {
                    return this.parseTernary(node);
                }
                return node;
            }

            // Доступ к свойству: obj.prop
            if (this.peekType('DOT')) {
                const node = this.parseMember(name);
                if (this.peekType('QUESTION')) {
                    return this.parseTernary(node);
                }
                return node;
            }

            // this
            if (name === 'this') {
                const node = { type: 'ThisExpression' };
                if (this.peekType('QUESTION')) {
                    return this.parseTernary(node);
                }
                return node;
            }

            // Обычный идентификатор
            const node = {
                type: 'Identifier',
                name: name
            };
            
            // ⭐ ТЕРНАРНЫЙ ОПЕРАТОР ПОСЛЕ ИДЕНТИФИКАТОРА
            if (this.peekType('QUESTION')) {
                return this.parseTernary(node);
            }
            return node;
        }

        // --- ГРУППИРОВКА ---

        // (выражение)
        if (token.type === 'LPAREN') {
            this.advance();
            const expr = this.parse();
            this.expect('RPAREN');
            
            if (this.peekType('QUESTION')) {
                return this.parseTernary(expr);
            }
            return expr;
        }

        this.error(`Неожиданный токен: ${token.type} (${token.value})`);
    }

    // ========== ВСПОМОГАТЕЛЬНЫЕ МЕТОДЫ ==========

    // Парсинг тернарного оператора
    parseTernary(condition) {
        this.expect('QUESTION');
        const thenExpr = this.parseLogical();
        this.expect('COLON');
        const elseExpr = this.parseLogical();
        
        return {
            type: 'TernaryExpression',
            condition: condition,
            then: thenExpr,
            else: elseExpr
        };
    }

    // Парсинг массива
    parseArray() {
        this.expect('LBRACKET');
        const elements = [];
        
        while (!this.peekType('RBRACKET')) {
            this.skipComments();
            if (this.peekType('RBRACKET')) break;
            elements.push(this.parse());
            if (!this.match('COMMA')) break;
        }
        
        this.expect('RBRACKET');
        return {
            type: 'ArrayLiteral',
            elements: elements
        };
    }

    // Парсинг объекта
    parseObject() {
        this.expect('LBRACE');
        const properties = [];
        
        this.skipComments();
        
        while (!this.peekType('RBRACE')) {
            this.skipComments();
            if (this.peekType('RBRACE')) break;
            
            // Ключ — идентификатор
            const key = this.expect('IDENTIFIER').value;
            this.skipComments();
            this.expect('COLON');
            this.skipComments();
            const value = this.parse();
            properties.push({ key, value });
            
            this.skipComments();
            if (!this.match('COMMA')) break;
        }
        
        this.expect('RBRACE');
        return {
            type: 'ObjectLiteral',
            properties: properties
        };
    }

    // Парсинг стрелочной функции
    parseArrowFunction() {
        this.expect('LPAREN');
        const { params, restParam } = this.parseFunctionParams();
        this.expect('RPAREN');

        // Опциональный тип возврата: -> int
        let returnType = 'any';
        if (this.match('RETURN_ARROW')) {
            returnType = this.expect('IDENTIFIER').value;
        }

        this.expect('ARROW'); // =>
        const body = this.parseBlock();

        return {
            type: 'FunctionDeclaration',
            name: null,
            params: params,
            restParam: restParam,
            useObjectParams: false,
            returnType: returnType,
            body: body,
            isArrow: true
        };
    }

    // Парсинг параметров функции
    parseFunctionParams() {
        const params = [];
        let restParam = null;

        if (this.peekType('RPAREN')) {
            return { params, restParam };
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
            let defaultValue = null;

            // : type
            if (this.match('COLON')) {
                type = this.expect('IDENTIFIER').value;
            }

            // = значение
            if (this.match('ASSIGN')) {
                defaultValue = this.parse();
            }

            params.push({ name, type, default: defaultValue });

            if (!this.match('COMMA')) break;
        }

        return { params, restParam };
    }

    // Парсинг блока (использует StatementParser)
    parseBlock() {
		this.expect('LBRACE');
		const statements = [];
		
		while (!this.peekType('RBRACE')) {
			this.skipComments();
			if (this.peekType('RBRACE')) break;
			
			// ⭐ ПРОВЕРЯЕМ НА RETURN
			if (this.peekType('RETURN')) {
				this.advance(); // съедаем return
				let value = null;
				// Проверяем, есть ли выражение после return
				if (!this.peekType('RBRACE') && !this.peekType('SEMICOLON')) {
					value = this.parse();
				}
				statements.push({
					type: 'ReturnStatement',
					value: value
				});
				this.match('SEMICOLON');
				continue;
			}
			
			// Всё остальное — выражение
			const expr = this.parse();
			statements.push({
				type: 'ExpressionStatement',
				expression: expr
			});
		}
		
		this.expect('RBRACE');
		return {
			type: 'BlockStatement',
			body: statements
		};
	}

	// Проверка, является ли начало блока (для стрелочных функций)
	isBlockStart() {
		const state = this.saveState();
		try {
			this.expect('LBRACE');
			// Если после { идёт идентификатор с : — это объект
			if (this.peekType('IDENTIFIER')) {
				const name = this.peek().value;
				this.advance();
				if (this.peekType('COLON')) {
					this.restoreState(state);
					return false; // это объект
				}
			}
			this.restoreState(state);
			return true; // это блок
		} catch (e) {
			this.restoreState(state);
			return false;
		}
	}

    // Парсинг вызова функции
    parseCall(name) {
        this.expect('LPAREN');
        const args = [];
        
        while (!this.peekType('RPAREN')) {
            this.skipComments();
            if (this.peekType('RPAREN')) break;
            args.push(this.parse());
            if (!this.match('COMMA')) break;
        }
        
        this.expect('RPAREN');
        return {
            type: 'CallExpression',
            name: name,
            arguments: args
        };
    }

    // Парсинг доступа к свойству
    parseMember(name) {
        let obj = {
            type: 'Identifier',
            name: name
        };

        while (this.peekType('DOT')) {
            this.advance();
            const property = this.expect('IDENTIFIER').value;
            
            // Вызов метода: obj.method()
            if (this.peekType('LPAREN')) {
                this.expect('LPAREN');
                const args = [];
                while (!this.peekType('RPAREN')) {
                    this.skipComments();
                    if (this.peekType('RPAREN')) break;
                    args.push(this.parse());
                    if (!this.match('COMMA')) break;
                }
                this.expect('RPAREN');
                return {
                    type: 'MemberCallExpression',
                    object: obj,
                    property: property,
                    arguments: args
                };
            }
            
            // Обычное свойство: obj.prop
            obj = {
                type: 'MemberExpression',
                object: obj,
                property: property
            };
        }
        
        return obj;
    }

    // Парсинг new ClassName()
    parseNew() {
        const className = this.expect('IDENTIFIER').value;
        this.expect('LPAREN');
        const args = [];
        
        while (!this.peekType('RPAREN')) {
            this.skipComments();
            if (this.peekType('RPAREN')) break;
            args.push(this.parse());
            if (!this.match('COMMA')) break;
        }
        
        this.expect('RPAREN');
        return {
            type: 'NewExpression',
            className: className,
            arguments: args
        };
    }
}
