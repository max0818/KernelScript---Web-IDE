// 5_Class.js — Парсинг классов (независимый модуль)
// Использует PositionManager, ExpressionParser, StatementParser

class ClassParser extends BaseParser {
    constructor() {
        super();
        this.expressionParser = new ExpressionParser();
        this.statementParser = new StatementParser();
    }

    // ========== ПАРСИНГ КЛАССА ==========
    parseClass() {
        this.expect('CLASS');
        const name = this.expect('IDENTIFIER').value;
        
        let superClass = null;
        if (this.match('EXTENDS')) {
            superClass = this.expect('IDENTIFIER').value;
        }

        this.expect('LBRACE');
        
        const properties = [];
        const staticProperties = [];
        const methods = [];
        let constructor = null;

        while (!this.peekType('RBRACE')) {
            this.skipComments();
            if (this.peekType('RBRACE')) break;

            // ⭐ STATIC
            let isStatic = false;
            if (this.match('STATIC')) {
                isStatic = true;
            }

            // ⭐ PRIVATE (только для полей и методов, НЕ для конструктора)
            let isPrivate = false;
            if (this.match('PRIVATE')) {
                isPrivate = true;
            }

            // ⭐ КОНСТРУКТОР — ПРОВЕРЯЕМ ПЕРВЫМ!
            if (this.peekType('INIT')) {
                if (constructor) {
                    this.error('Класс может иметь только один конструктор');
                }
                // Сбрасываем флаги, если они были установлены
                if (isStatic) {
                    this.error('Конструктор не может быть статическим');
                }
                if (isPrivate) {
                    this.error('Конструктор не может быть приватным');
                }
                constructor = this.parseMethod('init', false, false);
                continue;
            }

            // ⭐ МЕТОДЫ (могут иметь static и private)
            if (this.peekType('IDENTIFIER')) {
                const token = this.peek();
                const methodName = token.value;
                
                if (this.peekNext()?.type === 'LPAREN') {
                    const method = this.parseMethod(methodName, isStatic, isPrivate);
                    if (isStatic) {
                        staticProperties.push(method);
                    } else {
                        methods.push(method);
                    }
                    continue;
                }
            }

            // ⭐ ПОЛЯ (могут иметь static и private)
            if (this.peekType('IDENTIFIER')) {
                const field = this.parseField(isStatic, isPrivate);
                if (isStatic) {
                    staticProperties.push(field);
                } else {
                    properties.push(field);
                }
                continue;
            }

            this.error(`Неожиданный токен в классе: ${this.peek().type}`);
        }

        this.expect('RBRACE');

        return {
            type: 'ClassDeclaration',
            name: name,
            superClass: superClass,
            properties: properties,
            staticProperties: staticProperties,
            methods: methods,
            constructor: constructor
        };
    }

    // ========== ПАРСИНГ ПОЛЯ ==========
    parseField(isStatic = false, isPrivate = false) {
		const name = this.expect('IDENTIFIER').value;
		
		let fieldType = 'any';
		if (this.match('COLON')) {
			fieldType = this.expect('IDENTIFIER').value;
		}

		let value = null;
		if (this.match('ASSIGN')) {
			value = this.expressionParser.parse();
		}

		this.match('SEMICOLON');

		return {
			type: 'FieldDeclaration',      // ← ИСПРАВЛЕНО!
			name: name,
			fieldType: fieldType,          // ← ИСПРАВЛЕНО!
			value: value,
			isStatic: isStatic,
			isPrivate: isPrivate
		};
	}

    // ========== ПАРСИНГ МЕТОДА ==========
    parseMethod(name, isStatic = false, isPrivate = false) {
   		// ⭐ ПРОВЕРЯЕМ: если INIT — съедаем INIT, иначе IDENTIFIER
		if (this.peekType('INIT')) {
			this.expect('INIT');  // съедаем 'init'
		} else {
			this.expect('IDENTIFIER'); // съедаем имя метода
		}

        this.expect('LPAREN');
        const { params, restParam, useObjectParams } = this.parseMethodParams();
        this.expect('RPAREN');

        // Опциональный тип возврата: -> int
        let returnType = 'any';
        if (this.match('RETURN_ARROW')) {
            returnType = this.expect('IDENTIFIER').value;
        }

        const body = this.parseBlock();

        return {
            type: 'MethodDeclaration',
            name: name,
            params: params,
            restParam: restParam,
            useObjectParams: useObjectParams,
            returnType: returnType,
            body: body,
            isStatic: isStatic,
            isPrivate: isPrivate,
            isConstructor: name === 'init'
        };
    }

    // ========== ПАРСИНГ ПАРАМЕТРОВ МЕТОДА ==========
    parseMethodParams() {
        const params = [];
        let restParam = null;
        let useObjectParams = false;

        if (this.peekType('RPAREN')) {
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
                
                if (this.peek().type !== 'RPAREN') {
                    this.error('После rest-параметра не может быть других параметров');
                }
                break;
            }

            // Обычный параметр
            const name = this.expect('IDENTIFIER').value;
            let type = 'any';
            let defaultValue = null;

            if (this.match('COLON')) {
                type = this.expect('IDENTIFIER').value;
            }

            if (this.match('ASSIGN')) {
                defaultValue = this.expressionParser.parse();
            }

            params.push({ name, type, default: defaultValue });

            if (!this.match('COMMA')) break;
        }

        return { params, restParam, useObjectParams };
    }

    // ========== ПАРСИНГ БЛОКА ==========
    parseBlock() {
        return this.statementParser.parseBlock();
    }
}
