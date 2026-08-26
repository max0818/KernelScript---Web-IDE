// 2_Environment.js — ОКРУЖЕНИЕ (УПРАВЛЕНИЕ ПЕРЕМЕННЫМИ И ОБЛАСТЯМИ ВИДИМОСТИ)

class Environment {
    // ========== КОНСТРУКТОР ==========
    constructor(parent = null) {
        this.parent = parent;           // Родительское окружение (для вложенных областей)
        this.variables = {};            // Переменные: { name: { value, type, kind, isConst } }
        this.functions = {};            // Функции: { name: { params, body, closure, ... } }
        this.classes = {};              // Классы: { name: { properties, methods, ... } }
        this.constants = new Set();     // Имена констант (для быстрой проверки)
    }

    // ========== ОСНОВНЫЕ МЕТОДЫ ==========

    // Объявление переменной
    declare(name, value = null, type = 'any', kind = 'var', isConst = false, arrayElementType = null) {
        // Проверяем, не объявлена ли уже переменная в текущей области
        if (this.variables[name] !== undefined) {
            throw new Error(`Переменная '${name}' уже объявлена в этой области`);
        }

		// ⭐ ПРОВЕРКА МАССИВА
		if (type === 'array' && arrayElementType && value !== null) {
			TypeSystem.checkArrayType(value, arrayElementType);
		}

        // Сохраняем переменную
        this.variables[name] = {
            value: value,
            type: type,
            kind: kind,
            isConst: isConst,
        	arrayElementType: arrayElementType || null
        };

        if (isConst) {
            this.constants.add(name);
        }

        InterpreterState.log(`📦 Объявлена переменная: ${name} = ${new BaseInterpreter().formatValue(value)} (${type}, ${kind})`);
        return value;
    }

    // Получение переменной (поиск по цепочке областей)
    get(name) {
        // Проверяем в текущей области
        if (this.variables[name] !== undefined) {
            return this.variables[name].value;
        }

        // Проверяем в родительской области (лексическая область видимости)
        if (this.parent) {
            return this.parent.get(name);
        }

        // Если не найдено — ошибка
        throw new Error(`Переменная '${name}' не определена`);
    }

    // Получение полной информации о переменной (для проверки типов и т.д.)
    getInfo(name) {
        if (this.variables[name] !== undefined) {
            return this.variables[name];
        }

        if (this.parent) {
            return this.parent.getInfo(name);
        }

        throw new Error(`Переменная '${name}' не определена`);
    }

    // Установка значения переменной
    set(name, value) {
        // Проверяем в текущей области
        if (this.variables[name] !== undefined) {
            const info = this.variables[name];
            
            // Проверка: константу нельзя изменить
            if (info.isConst) {
                throw new Error(`Нельзя изменить константу '${name}'`);
            }

            // ⭐ ПРОВЕРКА ТИПА МАССИВА
			if (info.type && info.type !== 'any') {
				const actualType = TypeSystem.getType(value);
				
				// Если это массив — проверяем элементы
				if (Array.isArray(value)) {
					TypeSystem.checkArrayType(value, info.type);
				} else {
					if (!TypeSystem.isCompatible(actualType, info.type)) {
						throw new Error(`Тип '${actualType}' не соответствует объявленному '${info.type}'`);
					}
				}
			}

            info.value = value;
            InterpreterState.log(`📝 Переменная изменена: ${name} = ${new BaseInterpreter().formatValue(value)}`);
            return value;
        }

        // Проверяем в родительской области
        if (this.parent) {
            return this.parent.set(name, value);
        }

        throw new Error(`Переменная '${name}' не определена`);
    }

    // Проверка существования переменной
    has(name) {
        if (this.variables[name] !== undefined) return true;
        if (this.parent) return this.parent.has(name);
        return false;
    }

    // ========== ФУНКЦИИ ==========

    // Объявление функции
    declareFunction(name, func) {
        if (this.functions[name] !== undefined) {
            throw new Error(`Функция '${name}' уже объявлена в этой области`);
        }
        this.functions[name] = func;
        InterpreterState.log(`📝 Объявлена функция: ${name}`);
    }

    // Получение функции
    getFunction(name) {
        if (this.functions[name] !== undefined) {
            return this.functions[name];
        }
        if (this.parent) {
            return this.parent.getFunction(name);
        }
        throw new Error(`Функция '${name}' не определена`);
    }

    // ========== КЛАССЫ ==========

    // Объявление класса
    declareClass(name, classDef) {
        if (this.classes[name] !== undefined) {
            throw new Error(`Класс '${name}' уже объявлен в этой области`);
        }
        this.classes[name] = classDef;
        InterpreterState.log(`📚 Объявлен класс: ${name}`);
    }

    // Получение класса
    getClass(name) {
        if (this.classes[name] !== undefined) {
            return this.classes[name];
        }
        if (this.parent) {
            return this.parent.getClass(name);
        }
        throw new Error(`Класс '${name}' не определён`);
    }

    // ========== УПРАВЛЕНИЕ ОБЛАСТЯМИ ==========

    // Создание дочерней области
    createChild() {
        return new Environment(this);
    }

    // Получить все переменные в текущей области (для отладки)
    getAll() {
        const result = {};
        for (const [name, info] of Object.entries(this.variables)) {
            result[name] = {
                value: info.value,
                type: info.type,
                kind: info.kind,
                isConst: info.isConst
            };
        }
        return result;
    }

    // Получить все переменные с учётом родительских областей
    getAllWithParents() {
        const result = this.parent ? this.parent.getAllWithParents() : {};
        for (const [name, info] of Object.entries(this.variables)) {
            result[name] = {
                value: info.value,
                type: info.type,
                kind: info.kind,
                isConst: info.isConst
            };
        }
        return result;
    }

    // ========== ВСПОМОГАТЕЛЬНЫЕ МЕТОДЫ ==========

    // Проверка, является ли переменная константой
    isConst(name) {
        return this.constants.has(name) || (this.parent && this.parent.isConst(name));
    }

    // Получение типа переменной
    getType(name) {
        const info = this.getInfo(name);
        return info.type;
    }

    // Удаление переменной (для завершения области)
    remove(name) {
        if (this.variables[name] !== undefined) {
            delete this.variables[name];
            this.constants.delete(name);
            return true;
        }
        return false;
    }

    // Очистка области
    clear() {
        this.variables = {};
        this.functions = {};
        this.classes = {};
        this.constants = new Set();
    }
}
