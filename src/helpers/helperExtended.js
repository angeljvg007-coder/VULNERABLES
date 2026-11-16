let themeHelpers = {
    compare: function (lvalue, operator, rvalue, options) {

        var operators, result;
    
        if (arguments.length < 3) {
            throw new Error("Handlerbars Helper 'compare' needs 2 parameters");
        }
    
        if (options === undefined) {
            options = rvalue;
            rvalue = operator;
            operator = "===";
        }
    
        operators = {
            '==': function (l, r) { return l == r; },
            '===': function (l, r) { return l === r; },
            '!=': function (l, r) { return l != r; },
            '!==': function (l, r) { return l !== r; },
            '<': function (l, r) { return l < r; },
            '>': function (l, r) { return l > r; },
            '<=': function (l, r) { return l <= r; },
            '>=': function (l, r) { return l >= r; },
            'typeof': function (l, r) { return typeof l == r; }
        };
    
        if (!operators[operator]) {
            throw new Error("Handlerbars Helper 'compare' doesn't know the operator " + operator);
        }
    
        result = operators[operator](lvalue, rvalue);
    
        if (result) {
            return options.fn(this);
        } else {
            return options.inverse(this);
        }
    
    },
    test2: function(value) {
        return "TEST2 " + value;
    },
    select: function(selected, options) {
        return options.fn(this)
          .replace( new RegExp(' value=\"' + selected + '\"'), '$& selected="selected"')
          .replace( new RegExp('>' + selected + '</option>'), ' selected="selected"$&');
      },
    checked: function(currentValue) {
        return (currentValue == '1') ? "checked" : "";
    },
    formatCurrency: function (number) {
        var formatted = new Intl.NumberFormat("es-MX", {
            style: 'currency',
            currency: 'MXN',
            minimumFractionDigits: 2
        }).format(number);
        return formatted;
    },
    concat: function (...args) {
        args.pop(); // Elimina el objeto de opciones al final
        return args.join('');
    },
    get_data_array: function(array, index, key) {
           return (array && array[index] && array[index][key]) || '';
    },
    getValue: function(data, fieldName) {
        if (!data || !fieldName) return '';

        const parts = fieldName.split('.');
        let value = data;

        for (const part of parts) {
            if (value && typeof value === 'object' && part in value) {
                value = value[part];
            } else {
                return '';
            }
        }

        return value;
    },
    get_data_value_: function(data, fieldName) {
        return data && data[fieldName] ? data[fieldName] : '';
    },
    getArray: function(path, options) {
        const keys = path.split('.');
        let result = options.data.root;

        for (let key of keys) {
            if (result && result.hasOwnProperty(key)) {
                result = result[key];
            } else {
                return []; // Ruta inv�lida
            }
        }

        return Array.isArray(result) ? result : [];
    },
    isSelected: function(optionValue, selectedValue) {
        if (!optionValue || !selectedValue) return '';
        return optionValue.toString().trim() === selectedValue.toString().trim() ? 'selected' : '';
    },
    formatNumber: function (number) {
    if (number === null || number === undefined || number === '') {
        return '';
    }

    return new Intl.NumberFormat("es-MX", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(number));
},
};

module.exports = themeHelpers;