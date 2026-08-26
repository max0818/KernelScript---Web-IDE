// 3_Types.js — СИСТЕМА ТИПОВ (ПРОВЕРКА, ПРИВЕДЕНИЕ, СОВМЕСТИМОСТЬ)

class TypeSystem {
    // ========== ОПРЕДЕЛЕНИЕ ТИПА ==========
    
    // Получить тип значения
    static getType(value) {
		if (value === null) return 'null';
		if (typeof value === 'boolean') return 'bool';
		if (typeof value === 'number') {
			return Number.isInteger(value) ? 'int' : 'float';
		}
		if (typeof value === 'string') return 'string';
		if (Array.isArray(value)) {
			// ⭐ ВОЗВРАЩАЕМ ТИП МАССИВА
			const elementType = TypeSystem.getArrayType(value);
			return elementType !== 'any' ? `array<${elementType}>` : 'array';
		}
		if (typeof value === 'object' && value !== null) {
			if (value.params !== undefined && value.body !== undefined) {
				return 'function';
			}
			return 'object';
		}
		if (typeof value === 'function') return 'function';
		return 'any';
	}

    // ========== ПРОВЕРКА СОВМЕСТИМОСТИ ==========
    
    // Проверить, совместимы ли типы
    static isCompatible(actual, expected) {
        // null совместим с любым типом (кроме примитивов)
        if (actual === 'null') return true;
        
        // any совместим с любым
        if (actual === 'any' || expected === 'any') return true;
        
        // int → float разрешено (безопасное расширение)
        if (actual === 'int' && expected === 'float') return true;
        
        // Точное совпадение
        return actual === expected;
    }

    // Проверить тип с учётом флага Typing
    static checkType(value, expectedType, context = '', arrayElementType = null) {
		if (!expectedType || expectedType === 'any') return true;
		
		const actualType = TypeSystem.getType(value);
		
		// ⭐ ПРОВЕРКА МАССИВА
		if (expectedType === 'array' && arrayElementType) {
			if (!Array.isArray(value)) {
				throw new Error(`Ожидался массив, получен ${actualType}${context ? ' в ' + context : ''}`);
			}
			TypeSystem.checkArrayType(value, arrayElementType);
			return true;
		}
		
		if (!TypeSystem.isCompatible(actualType, expectedType)) {
			throw new Error(
				`Тип '${actualType}' не соответствует ожидаемому '${expectedType}'${context ? ' в ' + context : ''}`
			);
		}
		
		return true;
	}

    // ========== ПРИВЕДЕНИЕ ТИПОВ ==========
    
    // Привести значение к указанному типу (если возможно)
    static cast(value, targetType) {
        if (value === null) return null;
        
        const currentType = TypeSystem.getType(value);
        
        // Если типы совместимы — возвращаем как есть
        if (TypeSystem.isCompatible(currentType, targetType)) {
            return value;
        }
        
        // Пытаемся привести
        switch (targetType) {
            case 'int':
                if (typeof value === 'number') {
                    return Math.floor(value);
                }
                if (typeof value === 'string') {
                    const num = parseInt(value, 10);
                    if (!isNaN(num)) return num;
                }
                throw new Error(`Невозможно привести ${currentType} к int`);
                
            case 'float':
                if (typeof value === 'number') {
                    return value;
                }
                if (typeof value === 'string') {
                    const num = parseFloat(value);
                    if (!isNaN(num)) return num;
                }
                if (currentType === 'int') return value;
                throw new Error(`Невозможно привести ${currentType} к float`);
                
            case 'string':
                if (value === null) return 'null';
                if (typeof value === 'object') {
                    try {
                        return JSON.stringify(value);
                    } catch (e) {
                        return String(value);
                    }
                }
                return String(value);
                
            case 'bool':
                if (typeof value === 'number') return value !== 0;
                if (typeof value === 'string') return value.length > 0;
                if (value === null) return false;
                if (typeof value === 'object') return Object.keys(value).length > 0;
                return Boolean(value);
                
            case 'array':
                if (Array.isArray(value)) return value;
                if (typeof value === 'object' && value !== null) {
                    return Object.values(value);
                }
                throw new Error(`Невозможно привести ${currentType} к array`);
                
            case 'object':
                if (typeof value === 'object' && value !== null) {
                    return value;
                }
                if (Array.isArray(value)) {
                    const obj = {};
                    value.forEach((item, index) => { obj[index] = item; });
                    return obj;
                }
                throw new Error(`Невозможно привести ${currentType} к object`);
                
            default:
                throw new Error(`Приведение к типу '${targetType}' не поддерживается`);
        }
    }

    // ========== ПРОВЕРКА НА ОПРЕДЕЛЁННЫЙ ТИП ==========
    
    // Проверить, является ли значение числом
    static isNumber(value) {
        return typeof value === 'number' && !isNaN(value);
    }

    // Проверить, является ли значение целым числом
    static isInteger(value) {
        return typeof value === 'number' && Number.isInteger(value);
    }

    // Проверить, является ли значение строкой
    static isString(value) {
        return typeof value === 'string';
    }

    // Проверить, является ли значение массивом
    static isArray(value) {
        return Array.isArray(value);
    }

    // Проверить, является ли значение объектом
    static isObject(value) {
        return typeof value === 'object' && value !== null && !Array.isArray(value);
    }

    // Проверить, является ли значение функцией
    static isFunction(value) {
        return typeof value === 'function' || 
               (typeof value === 'object' && value !== null && 
                value.params !== undefined && value.body !== undefined);
    }

    // ========== ОПЕРАЦИИ С ТИПАМИ ==========
    
    // Проверить, можно ли выполнить арифметическую операцию
    static checkArithmetic(left, right) {
        const leftType = TypeSystem.getType(left);
        const rightType = TypeSystem.getType(right);
        
        // Оба должны быть числами (int или float)
        if (leftType !== 'int' && leftType !== 'float') {
            throw new Error(`Левый операнд должен быть числом, получен ${leftType}`);
        }
        if (rightType !== 'int' && rightType !== 'float') {
            throw new Error(`Правый операнд должен быть числом, получен ${rightType}`);
        }
        
        // Результат — float, если хоть один операнд float
        return (leftType === 'float' || rightType === 'float') ? 'float' : 'int';
    }

    // Проверить, можно ли выполнить сравнение
    static checkComparison(left, right) {
        const leftType = TypeSystem.getType(left);
        const rightType = TypeSystem.getType(right);
        
        // Сравнивать можно только одинаковые типы (или числа между собой)
        if (leftType === 'int' || leftType === 'float') {
            if (rightType !== 'int' && rightType !== 'float') {
                throw new Error(`Нельзя сравнить число с ${rightType}`);
            }
            return 'bool';
        }
        
        if (leftType !== rightType) {
            throw new Error(`Нельзя сравнить ${leftType} и ${rightType}`);
        }
        
        return 'bool';
    }

    // ========== ПРОВЕРКА ФЛАГА TYPING ==========
    
    // Проверить, требуется ли явное указание типа
    static checkTypingRequired(hasTypingFlag, type, name, context = '') {
        if (hasTypingFlag) {
            if (!type || type === 'any') {
                throw new Error(
                    `Флаг Typing активен: необходимо указать конкретный тип для '${name}'${context ? ' в ' + context : ''}`
                );
            }
        }
        return true;
    }

	// ========== ТИП МАССИВА ==========
    
    // Получить тип элементов массива
    static getArrayType(arr) {
        if (!Array.isArray(arr) || arr.length === 0) {
            return 'any';  // Пустой массив — any
        }

        // Определяем тип первого элемента
        const firstType = TypeSystem.getType(arr[0]);
        
        // Проверяем все элементы
        for (let i = 1; i < arr.length; i++) {
            const itemType = TypeSystem.getType(arr[i]);
            if (itemType !== firstType) {
                return 'any';  // Разные типы → any
            }
        }
        
        return firstType;  // Все элементы одного типа
    }

    // Проверить, соответствует ли массив ожидаемому типу
    static checkArrayType(arr, expectedType) {
        if (!Array.isArray(arr)) {
            throw new Error(`Ожидался массив, получен ${TypeSystem.getType(arr)}`);
        }

        const arrayElementType = TypeSystem.getArrayType(arr);
        
        // Если ожидается any или array — пропускаем
        if (expectedType === 'any' || expectedType === 'array') {
            return true;
        }

        // Проверяем, что тип элементов соответствует
        if (!TypeSystem.isCompatible(arrayElementType, expectedType)) {
            throw new Error(
                `Элементы массива имеют тип '${arrayElementType}', ожидался '${expectedType}'`
            );
        }

        return true;
    }

    // Получить строковое представление типа массива
    static getArrayTypeString(arr) {
        const elementType = TypeSystem.getArrayType(arr);
        return `array<${elementType}>`;
    }
}
