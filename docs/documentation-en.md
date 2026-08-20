# KernelScript Documentation

**Status:** Active Development

---

## 📌 About the Language

KernelScript (KS) is a programming language with strong typing, modular architecture, and its own web-based development environment.

---

## 📦 Data Types

| Type | Description |
|-|-|
| `any` | Automatic type inference |
| `bool` | Boolean (`true` / `false`) |
| `int` | Integer number |
| `float` | Floating-point number |
| `string` | String |
| `array` | Array |
| `object` | Object |
| `function` | Function |

---

## 🧩 Values

- `null` — empty value
- `NaN` — not a number
- `Infinity` — infinity

---

## 📦 Variables and Constants

### Syntax

```ks
var name
var name: type
var name = value
var name: type = value

const name = value
const name: type = value
```

### Examples

```ks
var x: int = 10
const PI: float = 3.14
var name = "KernelScript"
```

---

## 📚 Arrays and Objects

```ks
var arr: array = [1, 2, 3]
var obj: object = { name: "KS", license: "MIT" }
```

---

## ➗ Operators

### Arithmetic
`+`, `-`, `*`, `/`, `%`, `**`

### Comparison
`==`, `!=`, `<`, `>`, `<=`, `>=`

### Logical
`and`, `or`, `not`

### Assignment
`=`, `+=`, `-=`, `*=`, `/=`, `++`, `--`

### Bitwise
`&`, `|`, `<<`, `>>`

---

## 🔁 Conditional Statements

### if / elif / else

```ks
if (x > 10) {
    print("x is greater than 10")
}

elif (x == 10) {
    print("x equals 10")
}

else {
    print("x is less than 10")
}
```

### match / case

```ks
match (x) {
    case (1) {
        print("One")
    }

    case (2) {
        print("Two")
    }

    case _ {
        print("Other")
    }
}
```

---

## 🔄 Loops

### while

```ks
var i = 0
while (i < 5) {
    print(i)
    i++
}
```

### break

```ks
while (true) {
    if (x == 0) {
        break
    }
}
```

---

## ⚙️ Functions

### Syntax

```ks
# Regular function

fun name(args) -> type {
    ...
    return value
    ...
}

# Arrow function

var name = (args) -> type => {
    ...
    return value
    ...
}
```

### Example

```ks
fun add(a: int, b: int) -> int {
    return a + b
}
```

### Features

- `...args` — rest parameter (any number of arguments)
- `-> type` — return type annotation

---

## 🏛️ Classes

### Base Class

```ks
class Animal {
    static private secret: int = 1234
    static sayEnd: string = " says hello"

    name: string

    init(name: string) {
        this.name = name
    }

    speak() {
        print(this.name + Animal.sayEnd)
    }
}
```

### Inheritance

```ks
class Dog extends Animal {
    init(name: string) {
        super(name)
    }
}
```

### Methods and Fields

- `init` — constructor
- `this` — reference to current object
- `super` — call parent constructor/methods
- `static` — static methods and fields
- `private` — private fields

---

## 🚩 Flags

Specified at the beginning of the file.

### List of Flags

| Flag | Description |
|-|-|
| `Typing` | Mandatory type annotations |
| `Console` | `print`, `input`, `clear` |
| `Math` | Mathematical functions |
| `String` | String methods |
| `Array` | Array methods |
| `Object` | Object methods |
| `JSON` | `stringify`, `parse` |
| `Navigator` | Date, system, devices |
| `CPU` | Processor operations |
| `RAM` | Memory operations |

---

## 📌 Special Features

- `int -> float` — allowed (safe widening)
- `Typing` flag requires explicit type declaration
- `;` — statement separator

---

## 🧪 Example Program

```ks
flag Console   # Adds print, input, clear
flag Math      # Adds math methods and constants
flag Typing    # Makes type declarations mandatory

fun circleArea(r: float) -> float {
    return Math.PI * r ** 2
}

var radius: float = 5.0
var area: float = circleArea(radius)

print("Circle area: " + area)

/*
Console output:

78.53981633974483
*/
```

```ks
# One-line program

flag Console; while (true) { print('Your value: ' + input('Enter a value: ')) }

/*
Console output (example):

Your value: 42
*/
```

---

## 📚 Methods by Flag

### Console
- `print(...value)` — output
- `input(text)` — input
- `clear()` — clear console

### Math
- `sqrt(x)` — square root
- `cbrt(x)` — cube root
- `random()` — random number from 0 to 1
- `ceil` — round up
- `round(x)` — smart rounding
- `floor(x)` — round down
- `min(...x)` — minimum
- `max(...x)` — maximum
- `PI` — π constant
- `E` — Euler's number
- `toInt(x)` — convert to `int`
- `toFloat(x)` — convert to `float`

### String (in development)
- `slice(start, end)` — extract substring
- `includes(sub)` — check if contains substring
- `repeat(n)` — repeat string n times
- `indexOf(sub, startPos)` — get index from start
- `lastIndexOf(sub, startPos)` — get index from end
- `toUpperCase()` — convert to uppercase
- `toLowerCase()` — convert to lowercase
- `toString(value)` — convert to string
- `size` — string length

### Array (in development)
- `includes(value)` — check if contains value
- `indexOf(value, startPos)` — get index from start
- `lastIndexOf(value, startPos)` — get index from end
- `push(value)` — append to end
- `pop()` — remove last element
- `copy()` — full copy of array
- `delete(index)` — remove element at index
- `typeOfArray()` — unified type of array elements
- `sort()` — sort array
- `forEach(func)` — iterate over all elements
- `size` — array length

### Object (in development)
- `getKeys()` — get all keys
- `getValues()` — get all values
- `getAll()` — get all fields
- `copy()` — full copy of object
- `in(key)` — check if key exists
- `delete(key)` — remove field by key
- `freeze()` — make object immutable
- `size` — number of fields

### JSON (in development)
- `stringify(obj)` — convert object to JSON string
- `parse(str)` — parse JSON string to object

### Navigator (in development)
- `System` — system operations and capabilities
- `Graphical` — graphics operations
- `FileSystem` — file system operations

### CPU (in development)
- `info()` — processor information
- `thread()` — thread operations
- `core()` — core operations
- `free()` — clear threads
- `call(address)` — CPU call
- `asm(code)` — inline assembly

### RAM (in development)
- `disableAutoFree()` — disable automatic garbage collection
- `info()` — memory information
- `read(address, size)` — read from memory
- `write(address, data)` — write to memory
- `free(address)` — free memory

---

## 📜 License

Project created by:

- Idea author, lead developer and owner — max0818
- Programmer and documentation author — DeepSeek

2026.
