// Парсинг выражений с приоритетами
class ExpressionParser extends BaseParser {
    constructor(tokens) {
        super(tokens);
    }

    parse() {
        return this.parseAssignment();
    }

    parseAssignment() {
        let left = this.parseLogical();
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
        if (this.match('QUESTION')) {
            const thenExpr = this.parse();
            this.expect('COLON');
            const elseExpr = this.parse();
            return {
                type: 'TernaryExpression',
                condition: left,
                then: thenExpr,
                else: elseExpr
            };
        }
        return left;
    }

    parseComparison() {
        let left = this.parseAdditive();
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

    parseAdditive() {
        let left = this.parseMultiplicative();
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

    parseMultiplicative() {
        let left = this.parseUnary();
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

    parseUnary() {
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

    parseExponentiation() {
        let left = this.parsePrimary();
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

    parsePrimary() {
		this.skipComments();
		const token = this.peek();

		// === ЧИСЛА ===
		if (token.type === 'INTEGER' || token.type === 'FLOAT') {
			this.advance();
			return {
				type: 'NumberLiteral',
				value: token.value
			};
		}

		// === СТРОКИ ===
		if (token.type === 'STRING') {
			this.advance();
			return {
				type: 'StringLiteral',
				value: token.value
			};
		}

		// === БУЛЕВЫ ЗНАЧЕНИЯ ===
		if (token.type === 'BOOLEAN') {
			this.advance();
			return {
				type: 'BooleanLiteral',
				value: token.value
			};
		}

		// === null, NaN, Infinity ===
		if (token.type === 'NULL' ||
			token.type === 'NAN' ||
			token.type === 'INFINITY') {
			this.advance();
			return {
				type: 'Identifier',
				name: token.raw
			};
		}

		// === МАССИВ [1, 2, 3] ===
		if (token.type === 'LBRACKET') {
			return this.parseArray();
		}

		// === ОБЪЕКТ {key: value} ===
		if (token.type === 'LBRACE') {
			return this.parseObject();
		}

		// === СТРЕЛОЧНАЯ ФУНКЦИЯ: fn(a: int, b: int) => { ... } ===
		if (token.type === 'FN') {
			this.advance(); // ⭐ СЪЕДАЕМ 'fn'!
			return this.parseArrowFunction();
		}

		// === ИДЕНТИФИКАТОР, ВЫЗОВ, NEW ===
		if (token.type === 'IDENTIFIER') {
			this.advance();
			const name = token.value;

			if (name === 'new') {
				return this.parseNew();
			}

			if (this.peekType('LPAREN')) {
				return this.parseCall(name);
			}

			if (this.peekType('DOT')) {
				return this.parseMember(name);
			}

			if (name === 'this') {
				return {
					type: 'ThisExpression'
				};
			}

			return {
				type: 'Identifier',
				name: name
			};
		}

		// === ВЫРАЖЕНИЕ В СКОБКАХ: (10 + 20) ===
		if (token.type === 'LPAREN') {
			this.advance();
			const expr = this.parse();
			this.expect('RPAREN');
			return expr;
		}

		this.error(`Неожиданный токен: ${token.type} (${token.value})`);
	}

    // ========== СТРЕЛОЧНАЯ ФУНКЦИЯ ==========
    parseArrowFunction() {
        this.expect('LPAREN');
        const params = [];

        // Парсим параметры
        if (!this.peekType('RPAREN')) {
            while (true) {
                this.skipComments();
                if (this.peekType('RPAREN')) break;

                const paramName = this.expect('IDENTIFIER').value;
                let paramType = null;

                if (this.match('COLON')) {
                    paramType = this.expect('IDENTIFIER').value;
                }

                params.push({ name: paramName, type: paramType });

                if (!this.match('COMMA')) break;
            }
        }

        this.expect('RPAREN');

        // Проверяем '=>' или '->'
        let returnType = null;
        if (this.match('RETURN_ARROW') || this.match('ARROW')) {
            if (this.peekType('IDENTIFIER')) {
                returnType = this.expect('IDENTIFIER').value;
            }
        } else {
            // Если нет '=>' или '->' — это не стрелочная функция
            this.error('Ожидается "=>" или "->" для стрелочной функции');
        }

        // Обязательный '=>'
        if (!this.match('ARROW')) {
            this.error('Ожидается "=>" для стрелочной функции');
        }

        // Парсим тело (блок)
        const body = this.parseBlock();

        return {
            type: 'FunctionDeclaration',
            name: null,
            params: params,
            restParam: null,
            useObjectParams: false,
            returnType: returnType,
            body: body,
            isArrow: true
        };
    }

    // ========== ПАРСИНГ БЛОКА ==========
    parseBlock() {
        const statementParser = new StatementParser(this.tokens);
        statementParser.pos = this.pos;
        const block = statementParser.parseBlock();
        this.pos = statementParser.pos;
        return block;
    }

    // ========== ОСТАЛЬНЫЕ МЕТОДЫ ==========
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

    parseObject() {
        this.expect('LBRACE');
        const properties = [];
        while (!this.peekType('RBRACE')) {
            this.skipComments();
            if (this.peekType('RBRACE')) break;
            const key = this.expect('IDENTIFIER').value;
            this.expect('COLON');
            const value = this.parse();
            properties.push({ key, value });
            if (!this.match('COMMA')) break;
        }
        this.expect('RBRACE');
        return {
            type: 'ObjectLiteral',
            properties: properties
        };
    }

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

    parseMember(name) {
        const obj = {
            type: 'Identifier',
            name: name
        };
        while (this.peekType('DOT')) {
            this.advance();
            const property = this.expect('IDENTIFIER').value;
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
            obj = {
                type: 'MemberExpression',
                object: obj,
                property: property
            };
        }
        return obj;
    }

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
