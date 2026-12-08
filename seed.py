# backend/seed.py
from database import SessionLocal
import models

def seed_data():
    db = SessionLocal()
    
    questions_data = [
        # --- LEVEL 1: Python Syntax (10 Questions) ---
        {"level": 1, "prompt_before": "Output text to console: ", "prompt_after": "('Hello, World!')", "correct_answer": "print"},
        {"level": 1, "prompt_before": "Indentation in Python indicates a ", "prompt_after": " of code.", "correct_answer": "block"},
        {"level": 1, "prompt_before": "Complete the if statement header: if 5 > 2", "prompt_after": "", "correct_answer": ":"},
        {"level": 1, "prompt_before": "Indentation requires at least ", "prompt_after": " space(s).", "correct_answer": "1"},
        {"level": 1, "prompt_before": "Print multiple values separated by commas: print('A'", "prompt_after": " 'B')", "correct_answer": ","},
        {"level": 1, "prompt_before": "Closing parenthesis for print: print('Python'", "prompt_after": "", "correct_answer": ")"},
        {"level": 1, "prompt_before": "Case matters in Python. Correct function call is ", "prompt_after": "('hi')", "correct_answer": "print"},
        {"level": 1, "prompt_before": "The most standard indentation uses ", "prompt_after": " spaces.", "correct_answer": "4"},
        {"level": 1, "prompt_before": "Statements in Python typically end with a new ", "prompt_after": ".", "correct_answer": "line"},
        {"level": 1, "prompt_before": "File extension for Python source scripts: app.", "prompt_after": "", "correct_answer": "py"},

        # --- LEVEL 2: Python Comments (10 Questions) ---
        {"level": 2, "prompt_before": "Start single-line comment: ", "prompt_after": " This is a comment", "correct_answer": "#"},
        {"level": 2, "prompt_before": "Triple-quote multiline comment opening: ", "prompt_after": "multiline comment\"\"\"", "correct_answer": "\"\"\""},
        {"level": 2, "prompt_before": "Comments are ignored by the Python ", "prompt_after": ".", "correct_answer": "interpreter"},
        {"level": 2, "prompt_before": "Inline comment after code: x = 5 ", "prompt_after": " set x", "correct_answer": "#"},
        {"level": 2, "prompt_before": "Single-quote triple-delimiter: ", "prompt_after": "multiline'''", "correct_answer": "'''"},
        {"level": 2, "prompt_before": "Disable a line of code from running: ", "prompt_after": "print('Do not run')", "correct_answer": "#"},
        {"level": 2, "prompt_before": "Does Python have a specific keyword for multiline comments? ", "prompt_after": "", "correct_answer": "no"},
        {"level": 2, "prompt_before": "Comments make the code more ", "prompt_after": ".", "correct_answer": "readable"},
        {"level": 2, "prompt_before": "A comment can be placed at the ", "prompt_after": " of a line of code.", "correct_answer": "end"},
        {"level": 2, "prompt_before": "Symbol for comment in Python: ", "prompt_after": "", "correct_answer": "#"},

        # --- LEVEL 3: Python Variables (10 Questions) ---
        {"level": 3, "prompt_before": "Assign 10 to variable x: x ", "prompt_after": " 10", "correct_answer": "="},
        {"level": 3, "prompt_before": "Assign multiple variables: x, y = 1", "prompt_after": " 2", "correct_answer": ","},
        {"level": 3, "prompt_before": "Variables are case-", "prompt_after": ".", "correct_answer": "sensitive"},
        {"level": 3, "prompt_before": "A variable name cannot start with a ", "prompt_after": ".", "correct_answer": "number"},
        {"level": 3, "prompt_before": "Valid snake_case assignment: my", "prompt_after": "var = 'Python'", "correct_answer": "_"},
        {"level": 3, "prompt_before": "Assign the same value to x, y, and z: x = y ", "prompt_after": " z = 'Orange'", "correct_answer": "="},
        {"level": 3, "prompt_before": "Unpack collection to variables: x, y, z ", "prompt_after": " ['apple', 'banana', 'cherry']", "correct_answer": "="},
        {"level": 3, "prompt_before": "Combine string variables in print: print(x ", "prompt_after": " y)", "correct_answer": "+"},
        {"level": 3, "prompt_before": "Output variable value to console: ", "prompt_after": "(myvar)", "correct_answer": "print"},
        {"level": 3, "prompt_before": "Character allowed besides letters and digits in variable names: ", "prompt_after": "", "correct_answer": "_"},

        # --- LEVEL 4: Python Data Types (10 Questions) ---
        {"level": 4, "prompt_before": "Inspect data type of variable: ", "prompt_after": "(x)", "correct_answer": "type"},
        {"level": 4, "prompt_before": "Text data type constructor / name: ", "prompt_after": "", "correct_answer": "str"},
        {"level": 4, "prompt_before": "Mapping data type name: ", "prompt_after": "", "correct_answer": "dict"},
        {"level": 4, "prompt_before": "Boolean data type name: ", "prompt_after": "", "correct_answer": "bool"},
        {"level": 4, "prompt_before": "Sequence type with brackets [1, 2]: ", "prompt_after": "", "correct_answer": "list"},
        {"level": 4, "prompt_before": "Immutable sequence type (1, 2): ", "prompt_after": "", "correct_answer": "tuple"},
        {"level": 4, "prompt_before": "Unordered unique elements collection: ", "prompt_after": "", "correct_answer": "set"},
        {"level": 4, "prompt_before": "Immutable version of a set: ", "prompt_after": "({'a', 'b'})", "correct_answer": "frozenset"},
        {"level": 4, "prompt_before": "Binary data type representing bytes: ", "prompt_after": "(5)", "correct_answer": "bytes"},
        {"level": 4, "prompt_before": "Data type representing range of numbers: ", "prompt_after": "(6)", "correct_answer": "range"},

        # --- LEVEL 5: Python Numbers (10 Questions) ---
        {"level": 5, "prompt_before": "Floating point number: x = 3.", "prompt_after": "value of pi(2 decimal places)", "correct_answer": "14"},
        {"level": 5, "prompt_before": "Complex number imaginary character: z = 2 + 3", "prompt_after": "", "correct_answer": "j"},
        {"level": 5, "prompt_before": "Module for generating random numbers: import ", "prompt_after": "", "correct_answer": "random"},
        {"level": 5, "prompt_before": "Integer numbers numeric type: ", "prompt_after": "", "correct_answer": "int"},
        {"level": 5, "prompt_before": "Scientific notation for float uses letter: y = 35", "prompt_after": "3", "correct_answer": "e"},
        {"level": 5, "prompt_before": "Negative integer assignment: x = ", "prompt_after": "32", "correct_answer": "-"},
        {"level": 5, "prompt_before": "Generate random integer within range: random.", "prompt_after": "(1, 10)", "correct_answer": "randrange"},
        {"level": 5, "prompt_before": "Is complex number convertible to int directly? ", "prompt_after": "", "correct_answer": "no"},
        {"level": 5, "prompt_before": "Type of 1.0 is ", "prompt_after": ".", "correct_answer": "float"},
        {"level": 5, "prompt_before": "Type of -5 is ", "prompt_after": ".", "correct_answer": "int"},

        # --- LEVEL 6: Python Casting (10 Questions) ---
        {"level": 6, "prompt_before": "Cast float 3.8 to int: x = ", "prompt_after": "(3.8)", "correct_answer": "int"},
        {"level": 6, "prompt_before": "Cast int 5 to float: y = ", "prompt_after": "(5)", "correct_answer": "float"},
        {"level": 6, "prompt_before": "Cast number to string: s = ", "prompt_after": "(2)", "correct_answer": "str"},
        {"level": 6, "prompt_before": "int('10') converts string to numeric value: ", "prompt_after": "", "correct_answer": "10"},
        {"level": 6, "prompt_before": "int(4.9) strips decimals and returns: ", "prompt_after": "", "correct_answer": "4"},
        {"level": 6, "prompt_before": "float('3') produces value: ", "prompt_after": "", "correct_answer": "3.0"},
        {"level": 6, "prompt_before": "str(3.14) produces string with quotes: '", "prompt_after": "'", "correct_answer": "3.14"},
        {"level": 6, "prompt_before": "Cast float string to float: val = ", "prompt_after": "('4.2')", "correct_answer": "float"},
        {"level": 6, "prompt_before": "Constructor used to convert to integer: ", "prompt_after": "()", "correct_answer": "int"},
        {"level": 6, "prompt_before": "Constructor used to convert to string: ", "prompt_after": "()", "correct_answer": "str"},

        # --- LEVEL 7: Python Strings (10 Questions) ---
        {"level": 7, "prompt_before": "Format string prefix: ", "prompt_after": "\"Value: {x}\"", "correct_answer": "f"},
        {"level": 7, "prompt_before": "Remove whitespace from ends: txt.", "prompt_after": "()", "correct_answer": "strip"},
        {"level": 7, "prompt_before": "Convert string to lowercase: txt.", "prompt_after": "()", "correct_answer": "lower"},
        {"level": 7, "prompt_before": "Return length of string: ", "prompt_after": "(txt)", "correct_answer": "len"},
        {"level": 7, "prompt_before": "Convert string to uppercase: txt.", "prompt_after": "()", "correct_answer": "upper"},
        {"level": 7, "prompt_before": "Replace characters in string: txt.", "prompt_after": "('H', 'J')", "correct_answer": "replace"},
        {"level": 7, "prompt_before": "Split string into list by separator: txt.", "prompt_after": "(',')", "correct_answer": "split"},
        {"level": 7, "prompt_before": "Slice string from index 2 to 5: b[2", "prompt_after": "5]", "correct_answer": ":"},
        {"level": 7, "prompt_before": "Check if substring in string: 'free' ", "prompt_after": " txt", "correct_answer": "in"},
        {"level": 7, "prompt_before": "Access first character of string a: a[", "prompt_after": "]", "correct_answer": "0"},

        # --- LEVEL 8: Python Booleans (10 Questions) ---
        {"level": 8, "prompt_before": "Evaluate boolean value of expression: ", "prompt_after": "(10 > 9)", "correct_answer": "bool"},
        {"level": 8, "prompt_before": "Boolean literal representing true state: ", "prompt_after": "", "correct_answer": "True"},
        {"level": 8, "prompt_before": "Boolean literal representing false state: ", "prompt_after": "", "correct_answer": "False"},
        {"level": 8, "prompt_before": "bool('') evaluates to: ", "prompt_after": "", "correct_answer": "False"},
        {"level": 8, "prompt_before": "bool(0) evaluates to: ", "prompt_after": "", "correct_answer": "False"},
        {"level": 8, "prompt_before": "bool(['apple']) evaluates to: ", "prompt_after": "", "correct_answer": "True"},
        {"level": 8, "prompt_before": "bool(None) evaluates to: ", "prompt_after": "", "correct_answer": "False"},
        {"level": 8, "prompt_before": "Comparison 10 == 9 returns: ", "prompt_after": "", "correct_answer": "False"},
        {"level": 8, "prompt_before": "Comparison 10 > 5 returns: ", "prompt_after": "", "correct_answer": "True"},
        {"level": 8, "prompt_before": "Built-in function to check if object is instance: ", "prompt_after": "(x, int)", "correct_answer": "isinstance"},

        # --- LEVEL 9: Python Operators (10 Questions) ---
        {"level": 9, "prompt_before": "Exponentiation operator: 2 ", "prompt_after": " 3", "correct_answer": "**"},
        {"level": 9, "prompt_before": "Floor division operator: 10 ", "prompt_after": " 3", "correct_answer": "//"},
        {"level": 9, "prompt_before": "Check object identity: x ", "prompt_after": " y", "correct_answer": "is"},
        {"level": 9, "prompt_before": "Check membership: 'apple' ", "prompt_after": " fruits", "correct_answer": "in"},
        {"level": 9, "prompt_before": "Modulus remainder operator: 10 ", "prompt_after": " 3", "correct_answer": "%"},
        {"level": 9, "prompt_before": "Logical AND keyword: if a > 0 ", "prompt_after": " b > 0:", "correct_answer": "and"},
        {"level": 9, "prompt_before": "Logical OR keyword: if a > 0 ", "prompt_after": " b > 0:", "correct_answer": "or"},
        {"level": 9, "prompt_before": "Logical NOT keyword: if ", "prompt_after": "(a > b):", "correct_answer": "not"},
        {"level": 9, "prompt_before": "Comparison operator for equal to: a ", "prompt_after": " b", "correct_answer": "=="},
        {"level": 9, "prompt_before": "Comparison operator for not equal: a ", "prompt_after": " b", "correct_answer": "!="},

        # --- LEVEL 10: Python Lists (10 Questions) ---
        {"level": 10, "prompt_before": "Add item to end of list: mylist.", "prompt_after": "('orange')", "correct_answer": "append"},
        {"level": 10, "prompt_before": "Insert at index 1: mylist.", "prompt_after": "(1, 'lemon')", "correct_answer": "insert"},
        {"level": 10, "prompt_before": "Remove and return item: mylist.", "prompt_after": "()", "correct_answer": "pop"},
        {"level": 10, "prompt_before": "Sort list items: mylist.", "prompt_after": "()", "correct_answer": "sort"},
        {"level": 10, "prompt_before": "Remove specific item by value: mylist.", "prompt_after": "('banana')", "correct_answer": "remove"},
        {"level": 10, "prompt_before": "Clear all items from list: mylist.", "prompt_after": "()", "correct_answer": "clear"},
        {"level": 10, "prompt_before": "Length of list: ", "prompt_after": "(mylist)", "correct_answer": "len"},
        {"level": 10, "prompt_before": "List constructor function: thislist = ", "prompt_after": "(('apple',))", "correct_answer": "list"},
        {"level": 10, "prompt_before": "Reverse order of list: mylist.", "prompt_after": "()", "correct_answer": "reverse"},
        {"level": 10, "prompt_before": "List indexing from end: last = mylist[", "prompt_after": "1]", "correct_answer": "-"},

        # --- LEVEL 11: Python Tuples (10 Questions) ---
        {"level": 11, "prompt_before": "Tuple literal bracket: t = ", "prompt_after": "'apple', 'banana')", "correct_answer": "("},
        {"level": 11, "prompt_before": "Single element tuple comma: thistuple = ('apple'", "prompt_after": ")", "correct_answer": ","},
        {"level": 11, "prompt_before": "Count occurrences in tuple: t.", "prompt_after": "('apple')", "correct_answer": "count"},
        {"level": 11, "prompt_before": "Find index of item in tuple: t.", "prompt_after": "('banana')", "correct_answer": "index"},
        {"level": 11, "prompt_before": "Convert tuple to list constructor: ", "prompt_after": "(thistuple)", "correct_answer": "list"},
        {"level": 11, "prompt_before": "Unpack tuple to variables: (green, yellow) ", "prompt_after": " fruits", "correct_answer": "="},
        {"level": 11, "prompt_before": "Tuples are immutable; they cannot be ", "prompt_after": ".", "correct_answer": "modified"},
        {"level": 11, "prompt_before": "Join two tuples: tuple3 = tuple1 ", "prompt_after": " tuple2", "correct_answer": "+"},
        {"level": 11, "prompt_before": "Multiply tuples: fruits * ", "prompt_after": "", "correct_answer": "2"},
        {"level": 11, "prompt_before": "Number of items in tuple: ", "prompt_after": "(thistuple)", "correct_answer": "len"},

        # --- LEVEL 12: Python Sets (10 Questions) ---
        {"level": 12, "prompt_before": "Add item to set: myset.", "prompt_after": "('orange')", "correct_answer": "add"},
        {"level": 12, "prompt_before": "Set delimiter symbol: s = ", "prompt_after": "'apple', 'banana'}", "correct_answer": "{"},
        {"level": 12, "prompt_before": "Union of two sets: set3 = set1.", "prompt_after": "(set2)", "correct_answer": "union"},
        {"level": 12, "prompt_before": "Keep only duplicates across sets: set1.", "prompt_after": "(set2)", "correct_answer": "intersection"},
        {"level": 12, "prompt_before": "Remove item without error if not present: myset.", "prompt_after": "('item')", "correct_answer": "discard"},
        {"level": 12, "prompt_before": "Remove item (raises KeyError if absent): myset.", "prompt_after": "('item')", "correct_answer": "remove"},
        {"level": 12, "prompt_before": "Remove all elements: myset.", "prompt_after": "()", "correct_answer": "clear"},
        {"level": 12, "prompt_before": "Create empty set using constructor: empty = ", "prompt_after": "()", "correct_answer": "set"},
        {"level": 12, "prompt_before": "Sets do not allow duplicate ", "prompt_after": ".", "correct_answer": "items"},
        {"level": 12, "prompt_before": "Difference between sets: set1.", "prompt_after": "(set2)", "correct_answer": "difference"},

        # --- LEVEL 13: Python Dictionaries (10 Questions) ---
        {"level": 13, "prompt_before": "Access value safely: thisdict.", "prompt_after": "('model')", "correct_answer": "get"},
        {"level": 13, "prompt_before": "Get all keys: thisdict.", "prompt_after": "()", "correct_answer": "keys"},
        {"level": 13, "prompt_before": "Get all values: thisdict.", "prompt_after": "()", "correct_answer": "values"},
        {"level": 13, "prompt_before": "Get key-value item tuples: thisdict.", "prompt_after": "()", "correct_answer": "items"},
        {"level": 13, "prompt_before": "Remove item with key: thisdict.", "prompt_after": "('brand')", "correct_answer": "pop"},
        {"level": 13, "prompt_before": "Remove last inserted item: thisdict.", "prompt_after": "()", "correct_answer": "popitem"},
        {"level": 13, "prompt_before": "Update dictionary with iterable: thisdict.", "prompt_after": "({'year': 2020})", "correct_answer": "update"},
        {"level": 13, "prompt_before": "Delete key with keyword: ", "prompt_after": " thisdict['model']", "correct_answer": "del"},
        {"level": 13, "prompt_before": "Clear all dictionary items: thisdict.", "prompt_after": "()", "correct_answer": "clear"},
        {"level": 13, "prompt_before": "Check if key in dict: if 'model' ", "prompt_after": " thisdict:", "correct_answer": "in"},

        # --- LEVEL 14: Python If...Else (10 Questions) ---
        {"level": 14, "prompt_before": "Else-if conditional keyword: ", "prompt_after": " b > a:", "correct_answer": "elif"},
        {"level": 14, "prompt_before": "Default fallback block keyword: ", "prompt_after": ":", "correct_answer": "else"},
        {"level": 14, "prompt_before": "Placeholder keyword in empty if: ", "prompt_after": "", "correct_answer": "pass"},
        {"level": 14, "prompt_before": "Short-hand ternary: print('A') if a > b ", "prompt_after": " print('B')", "correct_answer": "else"},
        {"level": 14, "prompt_before": "Opening statement keyword: ", "prompt_after": " x > 0:", "correct_answer": "if"},
        {"level": 14, "prompt_before": "Multiple conditions require logical: if a > 0 ", "prompt_after": " b > 0:", "correct_answer": "and"},
        {"level": 14, "prompt_before": "Condition either is true: if a > 0 ", "prompt_after": " b > 0:", "correct_answer": "or"},
        {"level": 14, "prompt_before": "Nested if requires proper ", "prompt_after": ".", "correct_answer": "indentation"},
        {"level": 14, "prompt_before": "Negate a condition: if ", "prompt_after": " a > b:", "correct_answer": "not"},
        {"level": 14, "prompt_before": "Colon ends an if header: if x == y", "prompt_after": "", "correct_answer": ":"},

        # --- LEVEL 15: Python While Loops (10 Questions) ---
        {"level": 15, "prompt_before": "Loop while true: ", "prompt_after": " i < 6:", "correct_answer": "while"},
        {"level": 15, "prompt_before": "Exit loop prematurely: ", "prompt_after": "", "correct_answer": "break"},
        {"level": 15, "prompt_before": "Skip to next iteration: ", "prompt_after": "", "correct_answer": "continue"},
        {"level": 15, "prompt_before": "Block executed when condition is false: ", "prompt_after": ":", "correct_answer": "else"},
        {"level": 15, "prompt_before": "Increment variable by 1: i ", "prompt_after": "= 1", "correct_answer": "+"},
        {"level": 15, "prompt_before": "Infinite loop condition: while ", "prompt_after": ":", "correct_answer": "True"},
        {"level": 15, "prompt_before": "While loops test condition ", "prompt_after": " each iteration.", "correct_answer": "before"},
        {"level": 15, "prompt_before": "Break exits the innermost ", "prompt_after": ".", "correct_answer": "loop"},
        {"level": 15, "prompt_before": "Decrement i by 1: i ", "prompt_after": "= 1", "correct_answer": "-"},
        {"level": 15, "prompt_before": "Syntax header terminator: while count > 0", "prompt_after": "", "correct_answer": ":"},

        # --- LEVEL 16: Python For Loops (10 Questions) ---
        {"level": 16, "prompt_before": "Iterate through items: ", "prompt_after": " x in fruits:", "correct_answer": "for"},
        {"level": 16, "prompt_before": "Generate sequence from 0 to 5: for x in ", "prompt_after": "(6):", "correct_answer": "range"},
        {"level": 16, "prompt_before": "Stop the loop: ", "prompt_after": "", "correct_answer": "break"},
        {"level": 16, "prompt_before": "Skip item in for loop: ", "prompt_after": "", "correct_answer": "continue"},
        {"level": 16, "prompt_before": "Code executed when loop finishes normally: ", "prompt_after": ":", "correct_answer": "else"},
        {"level": 16, "prompt_before": "The step parameter in range(2, 10, 2) is ", "prompt_after": ".", "correct_answer": "2"},
        {"level": 16, "prompt_before": "Iterate over string characters: for char ", "prompt_after": " 'banana':", "correct_answer": "in"},
        {"level": 16, "prompt_before": "Nested loop is a loop inside a ", "prompt_after": ".", "correct_answer": "loop"},
        {"level": 16, "prompt_before": "Placeholder inside empty for loop: ", "prompt_after": "", "correct_answer": "pass"},
        {"level": 16, "prompt_before": "Start parameter in range(3, 6) is ", "prompt_after": ".", "correct_answer": "3"},

        # --- LEVEL 17: Python Functions (10 Questions) ---
        {"level": 17, "prompt_before": "Define a function: ", "prompt_after": " my_function():", "correct_answer": "def"},
        {"level": 17, "prompt_before": "Return value from function: ", "prompt_after": " x * 5", "correct_answer": "return"},
        {"level": 17, "prompt_before": "Arbitrary arguments tuple prefix: def my_func(", "prompt_after": "args):", "correct_answer": "*"},
        {"level": 17, "prompt_before": "Arbitrary keyword arguments prefix: def my_func(", "prompt_after": "kwargs):", "correct_answer": "**"},
        {"level": 17, "prompt_before": "Default parameter value: def my_func(country = '", "prompt_after": "'):", "correct_answer": "Norway"},
        {"level": 17, "prompt_before": "Call function named my_func: ", "prompt_after": "()", "correct_answer": "my_func"},
        {"level": 17, "prompt_before": "Empty function placeholder: ", "prompt_after": "", "correct_answer": "pass"},
        {"level": 17, "prompt_before": "Positional-only argument separator: def func(x, ", "prompt_after": "):", "correct_answer": "/"},
        {"level": 17, "prompt_before": "Keyword-only argument separator: def func(", "prompt_after": ", x):", "correct_answer": "*"},
        {"level": 17, "prompt_before": "Recursion means a function calls ", "prompt_after": ".", "correct_answer": "itself"},

        # --- LEVEL 18: Python Lambda (10 Questions) ---
        {"level": 18, "prompt_before": "Define anonymous function: x = ", "prompt_after": " a : a + 10", "correct_answer": "lambda"},
        {"level": 18, "prompt_before": "Lambda with 2 arguments: lambda a, b ", "prompt_after": " a * b", "correct_answer": ":"},
        {"level": 18, "prompt_before": "Lambda functions can only have one ", "prompt_after": ".", "correct_answer": "expression"},
        {"level": 18, "prompt_before": "Apply lambda across list: ", "prompt_after": "(lambda x: x*2, mylist)", "correct_answer": "map"},
        {"level": 18, "prompt_before": "Filter list with lambda: ", "prompt_after": "(lambda x: x > 5, mylist)", "correct_answer": "filter"},
        {"level": 18, "prompt_before": "Anonymous functions have no ", "prompt_after": ".", "correct_answer": "name"},
        {"level": 18, "prompt_before": "Lambda keyword in Python: ", "prompt_after": "", "correct_answer": "lambda"},
        {"level": 18, "prompt_before": "Sort list by key lambda: sorted(lst, key=", "prompt_after": " x: x[1])", "correct_answer": "lambda"},
        {"level": 18, "prompt_before": "A lambda can take any number of ", "prompt_after": ".", "correct_answer": "arguments"},
        {"level": 18, "prompt_before": "Invoke lambda inline: (lambda x: x*2)(", "prompt_after": ")", "correct_answer": "5"},

        # --- LEVEL 19: Python Arrays (10 Questions) ---
        {"level": 19, "prompt_before": "Import array module: import ", "prompt_after": " as arr", "correct_answer": "array"},
        {"level": 19, "prompt_before": "Access first item: cars[", "prompt_after": "]", "correct_answer": "0"},
        {"level": 19, "prompt_before": "Return length of array: ", "prompt_after": "(cars)", "correct_answer": "len"},
        {"level": 19, "prompt_before": "Append element to cars array: cars.", "prompt_after": "('BMW')", "correct_answer": "append"},
        {"level": 19, "prompt_before": "Remove second element by index: cars.", "prompt_after": "(1)", "correct_answer": "pop"},
        {"level": 19, "prompt_before": "Remove element by value: cars.", "prompt_after": "('Volvo')", "correct_answer": "remove"},
        {"level": 19, "prompt_before": "Array elements are indexed starting at: ", "prompt_after": "", "correct_answer": "0"},
        {"level": 19, "prompt_before": "Iterate array items: for x ", "prompt_after": " cars:", "correct_answer": "in"},
        {"level": 19, "prompt_before": "Modify element at index 0: cars[0] ", "prompt_after": " 'Toyota'", "correct_answer": "="},
        {"level": 19, "prompt_before": "Reverse array elements: cars.", "prompt_after": "()", "correct_answer": "reverse"},

        # --- LEVEL 20: Python Classes & Objects (10 Questions) ---
        {"level": 20, "prompt_before": "Class definition keyword: ", "prompt_after": " Person:", "correct_answer": "class"},
        {"level": 20, "prompt_before": "Constructor method name: def __", "prompt_after": "__(self, name):", "correct_answer": "init"},
        {"level": 20, "prompt_before": "Reference current instance: def my_func(", "prompt_after": "):", "correct_answer": "self"},
        {"level": 20, "prompt_before": "String representation method: def __", "prompt_after": "__(self):", "correct_answer": "str"},
        {"level": 20, "prompt_before": "Instantiate Person class: p1 = ", "prompt_after": "('John')", "correct_answer": "Person"},
        {"level": 20, "prompt_before": "Access object property: print(p1.", "prompt_after": ")", "correct_answer": "name"},
        {"level": 20, "prompt_before": "Delete object property: ", "prompt_after": " p1.age", "correct_answer": "del"},
        {"level": 20, "prompt_before": "Delete object completely: ", "prompt_after": " p1", "correct_answer": "del"},
        {"level": 20, "prompt_before": "Empty class definition uses: ", "prompt_after": "", "correct_answer": "pass"},
        {"level": 20, "prompt_before": "Self parameter must be the ", "prompt_after": " parameter of any method.", "correct_answer": "first"},

        # --- LEVEL 21: Python Inheritance (10 Questions) ---
        {"level": 21, "prompt_before": "Inherit from Person: class Student(", "prompt_after": "):", "correct_answer": "Person"},
        {"level": 21, "prompt_before": "Call parent class constructor: ", "prompt_after": "().__init__(fname, lname)", "correct_answer": "super"},
        {"level": 21, "prompt_before": "Check subclass relationship: ", "prompt_after": "(Student, Person)", "correct_answer": "issubclass"},
        {"level": 21, "prompt_before": "Check if instance: ", "prompt_after": "(p1, Student)", "correct_answer": "isinstance"},
        {"level": 21, "prompt_before": "The class being inherited from is the ", "prompt_after": " class.", "correct_answer": "parent"},
        {"level": 21, "prompt_before": "The class that inherits is the ", "prompt_after": " class.", "correct_answer": "child"},
        {"level": 21, "prompt_before": "Child class can add its own new ", "prompt_after": ".", "correct_answer": "methods"},
        {"level": 21, "prompt_before": "Calling parent by name: Person.__", "prompt_after": "__(self, fname)", "correct_answer": "init"},
        {"level": 21, "prompt_before": "Parent class is also known as ", "prompt_after": " class.", "correct_answer": "base"},
        {"level": 21, "prompt_before": "Does super() require passing self? ", "prompt_after": "", "correct_answer": "no"},

        # --- LEVEL 22: Python Iterators (10 Questions) ---
        {"level": 22, "prompt_before": "Create iterator object: myit = ", "prompt_after": "(mytuple)", "correct_answer": "iter"},
        {"level": 22, "prompt_before": "Fetch next item in iterator: ", "prompt_after": "(myit)", "correct_answer": "next"},
        {"level": 22, "prompt_before": "Exception to terminate iteration: raise ", "prompt_after": "", "correct_answer": "StopIteration"},
        {"level": 22, "prompt_before": "Iterator method returning self: def __", "prompt_after": "__(self):", "correct_answer": "iter"},
        {"level": 22, "prompt_before": "Iterator method returning next item: def __", "prompt_after": "__(self):", "correct_answer": "next"},
        {"level": 22, "prompt_before": "Lists and tuples are ", "prompt_after": " objects.", "correct_answer": "iterable"},
        {"level": 22, "prompt_before": "Strings are also iterable: it = iter('", "prompt_after": "')", "correct_answer": "apple"},
        {"level": 22, "prompt_before": "The for loop actually creates an ", "prompt_after": " object internally.", "correct_answer": "iterator"},
        {"level": 22, "prompt_before": "An iterator retains its current ", "prompt_after": ".", "correct_answer": "state"},
        {"level": 22, "prompt_before": "Built-in function to step iterator: ", "prompt_after": "(it)", "correct_answer": "next"},

        # --- LEVEL 23: Python Polymorphism (10 Questions) ---
        {"level": 23, "prompt_before": "Polymorphism literally translates to many ", "prompt_after": ".", "correct_answer": "forms"},
        {"level": 23, "prompt_before": "Function behaving differently across types: ", "prompt_after": "('Hello')", "correct_answer": "len"},
        {"level": 23, "prompt_before": "Child class replaces parent method by ", "prompt_after": " it.", "correct_answer": "overriding"},
        {"level": 23, "prompt_before": "Looping heterogeneous objects: for x in (car1, boat1): x.", "prompt_after": "()", "correct_answer": "move"},
        {"level": 23, "prompt_before": "Does polymorphism require inheritance in Python? ", "prompt_after": "", "correct_answer": "no"},
        {"level": 23, "prompt_before": "Same method name across classes: c.move() and p.", "prompt_after": "()", "correct_answer": "move"},
        {"level": 23, "prompt_before": "len({'a': 1}) counts dictionary ", "prompt_after": ".", "correct_answer": "keys"},
        {"level": 23, "prompt_before": "len('abc') counts string ", "prompt_after": ".", "correct_answer": "characters"},
        {"level": 23, "prompt_before": "Python utilizes duck-", "prompt_after": " for polymorphism.", "correct_answer": "typing"},
        {"level": 23, "prompt_before": "Different classes having identical method signatures enables ", "prompt_after": ".", "correct_answer": "polymorphism"},

        # --- LEVEL 24: Python Scope (10 Questions) ---
        {"level": 24, "prompt_before": "Declare global variable inside function: ", "prompt_after": " x", "correct_answer": "global"},
        {"level": 24, "prompt_before": "Variable inside function belongs to ", "prompt_after": " scope.", "correct_answer": "local"},
        {"level": 24, "prompt_before": "Keyword for outer nested function scope: ", "prompt_after": " x", "correct_answer": "nonlocal"},
        {"level": 24, "prompt_before": "Variable defined in script body has ", "prompt_after": " scope.", "correct_answer": "global"},
        {"level": 24, "prompt_before": "Can local scope access global variables for reading? ", "prompt_after": "", "correct_answer": "yes"},
        {"level": 24, "prompt_before": "Local variable is destroyed once function ", "prompt_after": ".", "correct_answer": "terminates"},
        {"level": 24, "prompt_before": "Keyword to change global variable inside function: ", "prompt_after": "", "correct_answer": "global"},
        {"level": 24, "prompt_before": "Nonlocal keyword applies to ", "prompt_after": " functions.", "correct_answer": "nested"},
        {"level": 24, "prompt_before": "Can functions define variables with the same name as globals? ", "prompt_after": "", "correct_answer": "yes"},
        {"level": 24, "prompt_before": "Python scope lookup order acronym: ", "prompt_after": "", "correct_answer": "LEGB"},

        # --- LEVEL 25: Python Modules (10 Questions) ---
        {"level": 25, "prompt_before": "Load an external module: ", "prompt_after": " mymodule", "correct_answer": "import"},
        {"level": 25, "prompt_before": "Create alias during import: import mymodule ", "prompt_after": " mx", "correct_answer": "as"},
        {"level": 25, "prompt_before": "Import item from module: ", "prompt_after": " mymodule import person1", "correct_answer": "from"},
        {"level": 25, "prompt_before": "List all names in module: ", "prompt_after": "(mymodule)", "correct_answer": "dir"},
        {"level": 25, "prompt_before": "File extension for a module is .", "prompt_after": "", "correct_answer": "py"},
        {"level": 25, "prompt_before": "Import all names from module: from mymodule import ", "prompt_after": "", "correct_answer": "*"},
        {"level": 25, "prompt_before": "Built-in platform module: import ", "prompt_after": "", "correct_answer": "platform"},
        {"level": 25, "prompt_before": "Access module dictionary: mymodule.", "prompt_after": "['age']", "correct_answer": "person1"},
        {"level": 25, "prompt_before": "Module name attribute: __", "prompt_after": "__", "correct_answer": "name"},
        {"level": 25, "prompt_before": "Built-in module for mathematical operations: import ", "prompt_after": "", "correct_answer": "math"},

        # --- LEVEL 26: Python Dates (10 Questions) ---
        {"level": 26, "prompt_before": "Import datetime module: import ", "prompt_after": "", "correct_answer": "datetime"},
        {"level": 26, "prompt_before": "Current date and time: datetime.datetime.", "prompt_after": "()", "correct_answer": "now"},
        {"level": 26, "prompt_before": "Format date into string: x.", "prompt_after": "('%B')", "correct_answer": "strftime"},
        {"level": 26, "prompt_before": "Year 4-digit format code: %", "prompt_after": "", "correct_answer": "Y"},
        {"level": 26, "prompt_before": "Month full name format code: %", "prompt_after": "", "correct_answer": "B"},
        {"level": 26, "prompt_before": "Weekday full name format code: %", "prompt_after": "", "correct_answer": "A"},
        {"level": 26, "prompt_before": "Day of month format code: %", "prompt_after": "", "correct_answer": "d"},
        {"level": 26, "prompt_before": "Create date object: datetime.datetime(2020, 5, ", "prompt_after": ")", "correct_answer": "17"},
        {"level": 26, "prompt_before": "Hour 00-23 format code: %", "prompt_after": "", "correct_answer": "H"},
        {"level": 26, "prompt_before": "Minute format code: %", "prompt_after": "", "correct_answer": "M"},

        # --- LEVEL 27: Python Math (10 Questions) ---
        {"level": 27, "prompt_before": "Return lowest number: ", "prompt_after": "(5, 10, 25)", "correct_answer": "min"},
        {"level": 27, "prompt_before": "Return highest number: ", "prompt_after": "(5, 10, 25)", "correct_answer": "max"},
        {"level": 27, "prompt_before": "Return absolute value: ", "prompt_after": "(-7.25)", "correct_answer": "abs"},
        {"level": 27, "prompt_before": "Raise 4 to power 3: ", "prompt_after": "(4, 3)", "correct_answer": "pow"},
        {"level": 27, "prompt_before": "Square root with math module: math.", "prompt_after": "(64)", "correct_answer": "sqrt"},
        {"level": 27, "prompt_before": "Round upwards to integer: math.", "prompt_after": "(1.4)", "correct_answer": "ceil"},
        {"level": 27, "prompt_before": "Round downwards to integer: math.", "prompt_after": "(1.4)", "correct_answer": "floor"},
        {"level": 27, "prompt_before": "Constant for PI: math.", "prompt_after": "", "correct_answer": "pi"},
        {"level": 27, "prompt_before": "Import math module: import ", "prompt_after": "", "correct_answer": "math"},
        {"level": 27, "prompt_before": "Euler's constant in math module: math.", "prompt_after": "", "correct_answer": "e"},

        # --- LEVEL 28: Python JSON (10 Questions) ---
        {"level": 28, "prompt_before": "Parse JSON string to Python dict: json.", "prompt_after": "(x)", "correct_answer": "loads"},
        {"level": 28, "prompt_before": "Convert Python dict to JSON string: json.", "prompt_after": "(x)", "correct_answer": "dumps"},
        {"level": 28, "prompt_before": "Import json module: import ", "prompt_after": "", "correct_answer": "json"},
        {"level": 28, "prompt_before": "Format indentation in dumps: json.dumps(x, ", "prompt_after": "=4)", "correct_answer": "indent"},
        {"level": 28, "prompt_before": "Sort keys in json.dumps: json.dumps(x, sort_", "prompt_after": "=True)", "correct_answer": "keys"},
        {"level": 28, "prompt_before": "Python dict converts to JSON ", "prompt_after": ".", "correct_answer": "object"},
        {"level": 28, "prompt_before": "Python list converts to JSON ", "prompt_after": ".", "correct_answer": "array"},
        {"level": 28, "prompt_before": "Python True converts in JSON to ", "prompt_after": ".", "correct_answer": "true"},
        {"level": 28, "prompt_before": "Python None converts in JSON to ", "prompt_after": ".", "correct_answer": "null"},
        {"level": 28, "prompt_before": "Write JSON directly to file: json.", "prompt_after": "(data, f)", "correct_answer": "dump"},

        # --- LEVEL 29: Python RegEx (10 Questions) ---
        {"level": 29, "prompt_before": "Import regex module: import ", "prompt_after": "", "correct_answer": "re"},
        {"level": 29, "prompt_before": "Find all matches of pattern: re.", "prompt_after": "('ai', txt)", "correct_answer": "findall"},
        {"level": 29, "prompt_before": "Search string for match: re.", "prompt_after": "('^The', txt)", "correct_answer": "search"},
        {"level": 29, "prompt_before": "Replace matches with string: re.", "prompt_after": "('\\s', '9', txt)", "correct_answer": "sub"},
        {"level": 29, "prompt_before": "Split string by occurrences: re.", "prompt_after": "('\\s', txt)", "correct_answer": "split"},
        {"level": 29, "prompt_before": "RegEx character for any character: ", "prompt_after": "", "correct_answer": "."},
        {"level": 29, "prompt_before": "RegEx character for starts with: ", "prompt_after": "", "correct_answer": "^"},
        {"level": 29, "prompt_before": "RegEx character for ends with: ", "prompt_after": "", "correct_answer": "$"},
        {"level": 29, "prompt_before": "Zero or more occurrences symbol: ", "prompt_after": "", "correct_answer": "*"},
        {"level": 29, "prompt_before": "One or more occurrences symbol: ", "prompt_after": "", "correct_answer": "+"},

        # --- LEVEL 30: Python Try...Except (10 Questions) ---
        {"level": 30, "prompt_before": "Test block for errors: ", "prompt_after": ":", "correct_answer": "try"},
        {"level": 30, "prompt_before": "Handle error block: ", "prompt_after": " NameError:", "correct_answer": "except"},
        {"level": 30, "prompt_before": "Code executed regardless of error: ", "prompt_after": ":", "correct_answer": "finally"},
        {"level": 30, "prompt_before": "Manually raise exception: ", "prompt_after": " Exception('Error occurred')", "correct_answer": "raise"},
        {"level": 30, "prompt_before": "Execute code if no errors occurred: ", "prompt_after": ":", "correct_answer": "else"},
        {"level": 30, "prompt_before": "Catch error as variable: except Exception ", "prompt_after": " e:", "correct_answer": "as"},
        {"level": 30, "prompt_before": "Exception type for invalid index: ", "prompt_after": "", "correct_answer": "IndexError"},
        {"level": 30, "prompt_before": "Exception type for key missing in dict: ", "prompt_after": "", "correct_answer": "KeyError"},
        {"level": 30, "prompt_before": "Exception for zero division: ", "prompt_after": "", "correct_answer": "ZeroDivisionError"},
        {"level": 30, "prompt_before": "Raise TypeError keyword: ", "prompt_after": " TypeError('Only integers allowed')", "correct_answer": "raise"}
    ]

    db.query(models.Question).delete()
    db.commit()

    for q in questions_data:
        question = models.Question(**q)
        db.add(question)

    db.commit()
    print("Successfully seeded 300 questions (10 per module) across all 30 modules!")
    db.close()

if __name__ == "__main__":
    seed_data()