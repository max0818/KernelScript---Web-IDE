// Парсинг выражений с приоритетами
class ExpressionParser extends BaseParser {
    constructor(tokens) {
        super(tokens);
    }

    // ========== ТОЧКА ВХОДА ==========
    parse() {
        return this.parseAssignment();
    }

    // ========== УРОВЕНЬ 1: ПРИСВОЕНИЕ (=, +=, -=, *=, /=) ==========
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

    // ========== УРОВЕНЬ 2: ЛОГИКА (and, or, ? :) ==========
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

        // Тернарный оператор: condition ? then : else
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

    // ========== УРОВЕНЬ 3: СРАВНЕНИЕ (==, !=, <, >, <=, >=) ==========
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

    // ========== УРОВЕНЬ 4: СЛОЖЕНИЕ/ВЫЧИТАНИЕ (+, -) ==========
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

    // ========== УРОВЕНЬ 5: УМНОЖЕНИЕ/ДЕЛЕНИЕ (*, /, %) ==========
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

    // ========== УРОВЕНЬ 6: УНАРНЫЕ (-, not, ++, --) ==========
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

    // ========== УРОВЕНЬ 7: СТЕПЕНЬ (**) ==========
    parseExponentiation() {
        let left = this.parsePrimary();

        if (this.match('EXPONENT')) {
            const operator = this.previous().value;
            // Правая ассоциативность: a ** b ** c = a ** (b ** c)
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

    // ========== УРОВЕНЬ 8: ПЕРВИЧНЫЕ (числа, строки, идентификаторы, скобки) ==========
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

        // === ИДЕНТИФИКАТОР, ВЫЗОВ, NEW ===
        if (token.type === 'IDENTIFIER') {
            this.advance();
            const name = token.value;

            // new ClassName()
            if (name === 'new') {
                return this.parseNew();
            }

            // Вызов функции: name()
            if (this.peekType('LPAREN')) {
                return this.parseCall(name);
            }

            // Доступ к свойству: name.property
            if (this.peekType('DOT')) {
                return this.parseMember(name);
            }

            // this
            if (name === 'this') {
                return {
                    type: 'ThisExpression'
                };
            }

            // Обычный идентификатор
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

        // === СТРЕЛОЧНАЯ ФУНКЦИЯ: (a, b) => a + b ===
        // Проверяем, не начинается ли стрелочная функция
        if (token.type === 'LPAREN' && this.isArrowFunction()) {
            return this.parseArrowFunction();
        }

        // === НЕИЗВЕСТНЫЙ ТОКЕН ===
        this.error(`Неожиданный токен: ${token.type} (${token.value})`);
    }

    // ========== МАССИВЫ ==========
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

    // ========== ОБЪЕКТЫ ==========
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

    // ========== ВЫЗОВ ФУНКЦИЙ ==========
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

    // ========== MEMBER EXPRESSION (a.b) ==========
    parseMember(name) {
        const obj = {
            type: 'Identifier',
            name: name
        };

        while (this.peekType('DOT')) {
            this.advance(); // съедаем '.'
            const property = this.expect('IDENTIFIER').value;

            // Проверяем, не вызов ли это метода: a.b()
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

            // Обычный доступ к свойству: a.b
            obj = {
                type: 'MemberExpression',
                object: obj,
                property: property
            };
        }

        return obj;
    }

    // ========== NEW ==========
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

    // ========== СТРЕЛОЧНАЯ ФУНКЦИЯ ==========
    parseArrowFunction() {
        // Сохраняем позицию для отката
        const startPos = this.saveState();

        try {
            this.expect('LPAREN');
            const params = [];

            if (!this.peekType('RPAREN')) {
                while (true) {
                    this.skipComments();
                    if (this.peekType('RPAREN')) break;

                    // Параметр с типом: a: int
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
            this.expect('ARROW');

            // Тело: либо выражение, либо блок
            let body;
            if (this.peekType('LBRACE')) {
                body = this.parseBlock();
            } else {
                const expr = this.parse();
                body = {
                    type: 'BlockStatement',
                    body: [
                        {
                            type: 'ReturnStatement',
                            value: expr
                        }
                    ]
                };
            }

            return {
                type: 'FunctionDeclaration',
                name: null,
                params: params,
                restParam: null,
                useObjectParams: false,
                returnType: null,
                body: body,
                isArrow: true
            };
        } catch (e) {
            // Если ошибка — откатываемся и возвращаем null
            this.restoreState(startPos);
            return null;
        }
    }

    // ========== ПРОВЕРКА СТРЕЛОЧНОЙ ФУНКЦИИ ==========
    isArrowFunction() {
        const startPos = this.saveState();
        try {
            this.expect('LPAREN');
            while (!this.peekType('RPAREN')) {
                if (this.peekType('IDENTIFIER')) {
                    this.advance();
                    if (this.match('COLON')) {
                        this.expect('IDENTIFIER');
                    }
                } else {
                    this.restoreState(startPos);
                    return false;
                }
                if (!this.match('COMMA')) break;
            }
            this.expect('RPAREN');
            const result = this.peekType('ARROW');
            this.restoreState(startPos);
            return result;
        } catch (e) {
            this.restoreState(startPos);
            return false;
        }
    }

    // ========== ПАРСИНГ БЛОКА ==========
    parseBlock() {
        this.expect('LBRACE');
        const statements = [];

        while (!this.peekType('RBRACE')) {
            this.skipComments();
            if (this.peekType('RBRACE')) break;
            // Здесь будет вызов парсера утверждений
            // Пока просто заглушка
            this.error('Блоки пока не поддерживаются');
        }

        this.expect('RBRACE');
        return {
            type: 'BlockStatement',
            body: statements
        };
    }
}
