# Документация языка KernelScript (KS)

**Версия:** 2.0  
**Статус:** Активная разработка

---

## 📌 О языке

KernelScript (KS) — язык программирования со строгой типизацией, модульной архитектурой и собственной веб-средой разработки.

---

## 📦 Типы данных

| Тип | Описание |
|-----|----------|
| `any` | Автоматический вывод типа |
| `bool` | Логический (`true` / `false`) |
| `int` | Целое число |
| `float` | Число с плавающей точкой |
| `string` | Строка |
| `array` | Массив |
| `object` | Объект |
| `function` | Функция |

---

## 🧩 Значения

- `null` — пустое значение
- `NaN` — не число
- `Infinity` — бесконечность
- `pass` — заглушка для пустых блоков

---

## 📦 Переменные и константы

### Синтаксис

```ks
var имя
var имя: тип
var имя = значение
var имя: тип = значение

const имя = значение
const имя: тип = значение
```

### Примеры

```ks
var x: int = 10
const PI: float = 3.14
var name = "KernelScript"
```

---

## 📚 Массивы и объекты

```ks
var arr: array = [1, 2, 3]
var obj: object = { name: "KS", version: 2 }
```

---

## ➗ Операторы

### Арифметика
`+`, `-`, `*`, `/`, `%`, `**`

### Сравнение
`==`, `!=`, `<`, `>`, `<=`, `>=`

### Логика
`and`, `or`, `not`

### Присвоение
`=`, `+=`, `-=`, `*=`, `/=`, `++`, `--`

### Битовые
`&`, `|`, `<<`, `>>`

---

## 🔁 Условные операторы

### if / elif / else

```ks
if (x > 10):
    print("x больше 10")
elif (x == 10):
    print("x равен 10")
else:
    print("x меньше 10")
```

### switch / case / default

```ks
switch (x):
    case (1):
        print("Один")
        break
    case (2):
        print("Два")
        break
    default:
        print("Другое")
```

---

## 🔄 Циклы

### while

```ks
var i = 0
while (i < 5):
    print(i)
    i++
```

### break

```ks
while (true):
    if (x == 0):
        break
```

---

## ⚙️ Функции

### Синтаксис

```ks
fun имя(аргументы..) -> тип:
    код
    return значение
```

### Пример

```ks
fun add(a: int, b: int) -> int:
    return a + b
```

### Особенности

- `...args` — rest-параметр (любое число аргументов)
- `-> тип` — тип возвращаемого значения

---

## 🏛️ Классы

### Базовый класс

```ks
class Animal:
    var name: string

    init(name: string):
        this.name = name

    speak():
        print(this.name + " says hello")
```

### Наследование

```ks
class Dog extends Animal:
    init(name: string):
        super(name)
```

### Методы и поля

- `this` — обращение к текущему объекту
- `super()` — вызов родительского конструктора
- `static` — статические методы и поля

---

## 🚩 Флаги

Указываются в начале файла.

```ks
flag Console
flag Math
flag Typing
```

### Список флагов

| Флаг | Описание |
|------|----------|
| `Typing` | Обязательное указание типов |
| `Console` | `print`, `input`, `clear` |
| `Math` | Математические функции |
| `String` | Методы для строк |
| `Array` | Методы для массивов |
| `Object` | Методы для объектов |
| `JSON` | `stringify`, `parse` |
| `Navigator` | Дата, система, устройства |
| `CPU` | Работа с процессором |
| `RAM` | Работа с памятью |

---

## 📌 Система типов

- `int → float` — разрешено (безопасное расширение)
- `float → int` — запрещено (потеря данных)
- Проверка типов работает всегда
- Флаг `Typing` требует явного указания типа

---

## 🧪 Пример программы

```ks
flag Console
flag Math
flag Typing

fun circleArea(r: float) -> float:
    return Math.PI * r ** 2

var radius: float = 5.0
var area: float = circleArea(radius)

print("Площадь круга: " + area)
```

---

## 📚 Методы по флагам

### Console
- `print(value)` — вывод
- `input(text)` — ввод
- `clear()` — очистка

### Math
- `sqrt(x)` — квадратный корень
- `cbrt(x)` — кубический корень
- `random()` — число от 0 до 1
- `round(x)` — округление
- `floor(x)` — округление вниз
- `min(a, b, ...)` — минимум
- `max(a, b, ...)` — максимум
- `PI` — число π
- `E` — число Эйлера
- `toInt(x)` — преобразовать в `int`
- `toFloat(x)` — преобразовать в `float`

### String
- `slice(start, end)`
- `includes(sub)`
- `repeat(n)`
- `indexOf(sub)`
- `lastIndexOf(sub)`
- `toUpperCase()`
- `toLowerCase()`
- `toString()`
- `size` — длина строки

### Array
- `includes(value)`
- `indexOf(value)`
- `lastIndexOf(value)`
- `push(value)`
- `pop()`
- `copy()`
- `delete(index)`
- `typeOfArray()`
- `sort()`
- `forEach(fn)`
- `size` — длина массива

### Object
- `getKeys()`
- `getValues()`
- `getAll()`
- `copy()`
- `in(key)`
- `delete(key)`
- `freeze()`
- `size` — количество полей

### JSON
- `stringify(obj)`
- `parse(str)`

### Navigator
- `Date()` — дата и время
- `System.info()` — информация о системе
- `Keyboard`, `Mouse`, `Gamepad`, `Audio`, `2D`, `Network`, `Bluetooth`, `NFC`, `FileSystem`

### CPU
- `info()` — информация о процессоре
- `thread()` — работа с потоками
- `core()` — работа с ядрами
- `free()` — очистка потоков
- `call(address)` — вызов процессора
- `asm(code)` — ассемблерная вставка

### RAM
- `disableAutoFree()` — отключить автоматическую очистку
- `info()` — информация о памяти
- `read(address, size)` — чтение из памяти
- `write(address, data)` — запись в память
- `free(address)` — освободить память

---

## 📜 Лицензия

Проект создан **max0818 x DeepSeek**, 2026.
