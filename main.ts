// ============================================================
//              SMART HOME - KEYESTUDIO
//              MICRO:BIT KS4027 / KS4028
// ============================================================

// ------------------------------------------------------------
// VARIABLES
// ------------------------------------------------------------

let strip = neopixel.create(DigitalPin.P14, 4, NeoPixelMode.RGB)

let temperatura = 0
let humedad = 0
let lluvia = 0
let gasDetectado = 0
let movimiento = 0

let puertaAbierta = false
let ventanaAbierta = false

// ------------------------------------------------------------
// FUNCION: ABRIR PUERTA
// SERVO P8
// ------------------------------------------------------------

function abrirPuerta() {
    pins.servoWritePin(AnalogPin.P8, 90)
    puertaAbierta = true

    basic.showIcon(IconNames.Yes)

    I2C_LCD1602.clear()
    I2C_LCD1602.ShowString("PUERTA ABIERTA", 1, 0)
    I2C_LCD1602.ShowString("BIENVENIDO", 3, 1)
}

// ------------------------------------------------------------
// FUNCION: CERRAR PUERTA
// SERVO P8
// ------------------------------------------------------------

function cerrarPuerta() {
    pins.servoWritePin(AnalogPin.P8, 0)
    puertaAbierta = false

    basic.showIcon(IconNames.No)

    I2C_LCD1602.clear()
    I2C_LCD1602.ShowString("PUERTA CERRADA", 1, 0)
    I2C_LCD1602.ShowString("SMART HOME", 3, 1)
}

// ------------------------------------------------------------
// FUNCION: ABRIR VENTANA
// SERVO P9
// ------------------------------------------------------------

function abrirVentana() {
    pins.servoWritePin(AnalogPin.P9, 90)
    ventanaAbierta = true
}

// ------------------------------------------------------------
// FUNCION: CERRAR VENTANA
// SERVO P9
// ------------------------------------------------------------

function cerrarVentana() {
    pins.servoWritePin(AnalogPin.P9, 0)
    ventanaAbierta = false
}

// ------------------------------------------------------------
// INICIO DEL SISTEMA
// ------------------------------------------------------------

serial.redirectToUSB()

basic.showString("HOME")

// Inicializar LCD
I2C_LCD1602.LcdInit(39)

I2C_LCD1602.clear()
I2C_LCD1602.ShowString("SMART HOME", 3, 0)
I2C_LCD1602.ShowString("INICIANDO...", 2, 1)

// RGB azul durante inicio
strip.showColor(neopixel.colors(NeoPixelColors.Blue))

// Apagar LED
pins.digitalWritePin(DigitalPin.P16, 0)

// Detener motor
pins.digitalWritePin(DigitalPin.P12, 0)
pins.digitalWritePin(DigitalPin.P13, 0)

// Posicion inicial de los servos
cerrarPuerta()
cerrarVentana()

basic.pause(2000)

I2C_LCD1602.clear()

// Estado normal
strip.showColor(neopixel.colors(NeoPixelColors.Green))

basic.showIcon(IconNames.Happy)

// ------------------------------------------------------------
// BOTON A
// ABRIR / CERRAR PUERTA
// ------------------------------------------------------------

input.onButtonPressed(Button.A, function () {

    if (puertaAbierta) {
        cerrarPuerta()
    } else {
        abrirPuerta()
    }

    basic.pause(1500)
})

// ------------------------------------------------------------
// BOTON B
// ABRIR / CERRAR VENTANA MANUALMENTE
// ------------------------------------------------------------

input.onButtonPressed(Button.B, function () {

    // Si está lloviendo, no permitimos abrir la ventana
    if (lluvia > 500) {

        cerrarVentana()

        I2C_LCD1602.clear()
        I2C_LCD1602.ShowString("LLUVIA!", 5, 0)
        I2C_LCD1602.ShowString("VENTANA CERRADA", 0, 1)

        basic.showIcon(IconNames.Umbrella)

    } else {

        if (ventanaAbierta) {
            cerrarVentana()

            I2C_LCD1602.clear()
            I2C_LCD1602.ShowString("VENTANA", 4, 0)
            I2C_LCD1602.ShowString("CERRADA", 4, 1)

        } else {
            abrirVentana()

            I2C_LCD1602.clear()
            I2C_LCD1602.ShowString("VENTANA", 4, 0)
            I2C_LCD1602.ShowString("ABIERTA", 4, 1)
        }
    }

    basic.pause(1500)
})

// ------------------------------------------------------------
// BOTONES A + B
// MOSTRAR ESTADO GENERAL
// ------------------------------------------------------------

input.onButtonPressed(Button.AB, function () {

    I2C_LCD1602.clear()

    I2C_LCD1602.ShowString(
        "T:" + temperatura + " H:" + humedad,
        0,
        0
    )

    I2C_LCD1602.ShowString(
        "RAIN:" + lluvia,
        0,
        1
    )

    basic.showString("INFO")

    basic.pause(2000)
})

// ============================================================
//                   SISTEMA PRINCIPAL
// ============================================================

basic.forever(function () {

    // --------------------------------------------------------
    // 1. LEER SENSOR DE LLUVIA / VAPOR
    // P0
    // --------------------------------------------------------

    lluvia = pins.analogReadPin(AnalogPin.P0)


    // --------------------------------------------------------
    // 2. LEER SENSOR PIR
    // P15
    // --------------------------------------------------------

    movimiento = pins.digitalReadPin(DigitalPin.P15)


    // --------------------------------------------------------
    // 3. LEER SENSOR MQ-2
    // P1
    //
    // En el kit oficial:
    // 0 = detecta gas
    // 1 = estado normal
    // --------------------------------------------------------

    gasDetectado = pins.digitalReadPin(DigitalPin.P1)


    // --------------------------------------------------------
    // 4. LEER DHT11
    // P2
    // --------------------------------------------------------

    dht11_dht22.queryData(
        DHTtype.DHT11,
        DigitalPin.P2,
        true,
        false,
        false
    )

    if (dht11_dht22.readDataSuccessful()) {

        temperatura = dht11_dht22.readData(
            dataType.temperature
        )

        humedad = dht11_dht22.readData(
            dataType.humidity
        )
    }


    // ========================================================
    // PRIORIDAD 1 - ALERTA DE GAS
    // ========================================================

    if (gasDetectado == 0) {

        // RGB ROJO
        strip.showColor(neopixel.colors(NeoPixelColors.Red))

        // LED PARPADEA
        pins.digitalWritePin(DigitalPin.P16, 1)

        // Mostrar alerta
        I2C_LCD1602.clear()
        I2C_LCD1602.ShowString("!!! ALERTA GAS", 1, 0)
        I2C_LCD1602.ShowString("REVISAR SENSOR", 1, 1)

        basic.showIcon(IconNames.Skull)

        // Alarma sonora
        music.playTone(988, music.beat(BeatFraction.Eighth))

        basic.pause(100)

        pins.digitalWritePin(DigitalPin.P16, 0)

        basic.pause(100)


        // ========================================================
        // PRIORIDAD 2 - LLUVIA DETECTADA
        // ========================================================

    } else if (lluvia > 500) {

        // CERRAR VENTANA AUTOMATICAMENTE
        cerrarVentana()

        // RGB AZUL
        strip.showColor(neopixel.colors(NeoPixelColors.Blue))

        // LED ENCENDIDO
        pins.digitalWritePin(DigitalPin.P16, 1)

        I2C_LCD1602.clear()
        I2C_LCD1602.ShowString("LLUVIA DETECTADA", 0, 0)
        I2C_LCD1602.ShowString("VENTANA CERRADA", 0, 1)

        basic.showIcon(IconNames.Umbrella)


        // ========================================================
        // PRIORIDAD 3 - TEMPERATURA ALTA
        // ========================================================

    } else if (temperatura >= 30) {

        // RGB NARANJA
        strip.showColor(neopixel.colors(NeoPixelColors.Orange))

        // ENCENDER VENTILADOR
        pins.digitalWritePin(DigitalPin.P13, 1)
        pins.digitalWritePin(DigitalPin.P12, 0)

        // LED
        pins.digitalWritePin(DigitalPin.P16, 1)

        I2C_LCD1602.clear()

        I2C_LCD1602.ShowString(
            "TEMP ALTA: " + temperatura,
            0,
            0
        )

        I2C_LCD1602.ShowString(
            "VENTILADOR ON",
            1,
            1
        )

        basic.showIcon(IconNames.Sad)


        // ========================================================
        // PRIORIDAD 4 - MOVIMIENTO
        // ========================================================

    } else if (movimiento == 1) {

        // RGB BLANCO
        strip.showColor(neopixel.colors(NeoPixelColors.White))

        // ENCENDER LUZ
        pins.digitalWritePin(DigitalPin.P16, 1)

        // DETENER MOTOR
        pins.digitalWritePin(DigitalPin.P12, 0)
        pins.digitalWritePin(DigitalPin.P13, 0)

        I2C_LCD1602.clear()
        I2C_LCD1602.ShowString("MOVIMIENTO", 3, 0)
        I2C_LCD1602.ShowString("LUZ ENCENDIDA", 1, 1)

        basic.showIcon(IconNames.Happy)


        // ========================================================
        // ESTADO NORMAL
        // ========================================================

    } else {

        // RGB VERDE
        strip.showColor(neopixel.colors(NeoPixelColors.Green))

        // APAGAR LED
        pins.digitalWritePin(DigitalPin.P16, 0)

        // DETENER VENTILADOR
        pins.digitalWritePin(DigitalPin.P12, 0)
        pins.digitalWritePin(DigitalPin.P13, 0)

        // MOSTRAR TEMPERATURA Y HUMEDAD

        I2C_LCD1602.clear()

        I2C_LCD1602.ShowString(
            "TEMP:" + temperatura + "C",
            0,
            0
        )

        I2C_LCD1602.ShowString(
            "HUM:" + humedad + "%",
            0,
            1
        )

        basic.showIcon(IconNames.Happy)
    }


    // --------------------------------------------------------
    // ENVIAR DATOS AL SERIAL
    // --------------------------------------------------------

    serial.writeValue("Temperatura", temperatura)

    serial.writeValue("Humedad", humedad)

    serial.writeValue("Lluvia", lluvia)

    serial.writeValue("Gas", gasDetectado)

    serial.writeValue("Movimiento", movimiento)


    // --------------------------------------------------------
    // ESPERA
    // --------------------------------------------------------

    basic.pause(500)
})