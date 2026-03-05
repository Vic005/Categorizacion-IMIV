// calculo_IMIV.js

// ============================================================
// FUNCIÓN GENÉRICA DE CÁLCULO - reemplaza las funciones calculate repetidas
// Parámetros:
//   tablaE: tabla de entrada (objeto con claves PM-L, PMd-L, etc.)
//   tablaS: tabla de salida
//   unidad: valor numérico (número de habitaciones, superficie/100, etc.)
//   extraData: objeto con campos adicionales para el resultado (ej: {escala: "Mayor"})
// ============================================================
function calcularViajesGenerico(tablaE, tablaS, unidad, extraData = {}) {
    const HORAS = ["PM-L", "PMd-L", "PT-L", "PMd-F", "PT-F"];

    const calcularFila = (tabla, hora) => {
        const f = tabla[hora];
        return {
            hora,
            privado: unidad * f.privado,
            publico: unidad * f.publico,
            peaton:  unidad * f.peaton,
            ciclo:   unidad * f.ciclo,
            inducido: 0
        };
    };

    const tablaEntrada = HORAS.map(h => calcularFila(tablaE, h));
    const tablaSalida  = HORAS.map(h => calcularFila(tablaS, h));
    const tablaTotal   = HORAS.map((h, i) => ({
        hora: h,
        privado: tablaEntrada[i].privado + tablaSalida[i].privado,
        publico: tablaEntrada[i].publico + tablaSalida[i].publico,
        peaton:  tablaEntrada[i].peaton  + tablaSalida[i].peaton,
        ciclo:   tablaEntrada[i].ciclo   + tablaSalida[i].ciclo,
        inducido: 0
    }));

    let maxPrivadoTotal = 0, maxOtrosTotal = 0;
    tablaTotal.forEach(v => {
        if (v.privado > maxPrivadoTotal) maxPrivadoTotal = v.privado;
        const otros = v.publico + v.peaton + v.ciclo;
        if (otros > maxOtrosTotal) maxOtrosTotal = otros;
    });

    return {
        ...extraData,
        tablaEntrada,
        tablaSalida,
        tablaTotal,
        maxPrivadoTotal,
        maxOtrosTotal,
        tipoIMIV_Vehiculos: determinarTipoIMIVVehiculos(maxPrivadoTotal),
        tipoIMIV_Otros:     determinarTipoIMIVOtros(maxOtrosTotal),
        areaDeInfluenciaVehiculos: determinarAreaDeInfluenciaVehiculos(maxPrivadoTotal),
        areaDeInfluenciaOtros:    determinarAreaDeInfluenciaOtros(maxOtrosTotal)
    };
}

let categoriasAgregadas = [];


const imivData = {
    "Casas": {
        fields: ["Superficie útil construida (m²)", "Número de casas"],
        tables_entrada: { 
            "0-50": {
                "PM-L":  { inducido_factor_base: 1, privado_prop: 0.07, publico_prop: 0.07, peaton_prop: 0.03, ciclo_prop: 0.01 },
                "PMd-L": { inducido_factor_base: 1, privado_prop: 0.07, publico_prop: 0.07, peaton_prop: 0.03, ciclo_prop: 0.01 },
                "PT-L":  { inducido_formula: (sp) => 1, privado_prop: 0.35, publico_prop: 0.37, peaton_prop: 0.16, ciclo_prop: 0.05 },
                "PMd-F": { inducido_factor_base: 1, privado_prop: 0.07, publico_prop: 0.07, peaton_prop: 0.03, ciclo_prop: 0.01 },
                "PT-F":  { inducido_factor_base: 1, privado_prop: 0.07, publico_prop: 0.07, peaton_prop: 0.03, ciclo_prop: 0.01 }
            },
            "51-60": {
                "PM-L":  { inducido_factor_base: 0.20, privado_prop: 0.40, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 },
                "PMd-L": { inducido_factor_base: 0.20, privado_prop: 0.40, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 },
                "PT-L":  { inducido_formula: (sp) => 1.0 + (0.02 * (sp - 50)), privado_prop: 0.40, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 },
                "PMd-F": { inducido_factor_base: 0.20, privado_prop: 0.40, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 },
                "PT-F":  { inducido_factor_base: 0.20, privado_prop: 0.40, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 }
            },
            "61-140": {
                "PM-L":  { inducido_factor_base: 0.2, privado_prop: 0.45, publico_prop: 0.27, peaton_prop: 0.15, ciclo_prop: 0.04 },
                "PMd-L": { inducido_factor_base: 0.2, privado_prop: 0.45, publico_prop: 0.27, peaton_prop: 0.15, ciclo_prop: 0.04 },
                "PT-L":  { inducido_formula: (sp) => 1.2 + (0.01 * (sp - 60)), privado_prop: 0.45, publico_prop: 0.27, peaton_prop: 0.15, ciclo_prop: 0.04 },
                "PMd-F": { inducido_factor_base: 0.2, privado_prop: 0.45, publico_prop: 0.27, peaton_prop: 0.15, ciclo_prop: 0.04 },
                "PT-F":  { inducido_factor_base: 0.2, privado_prop: 0.45, publico_prop: 0.27, peaton_prop: 0.15, ciclo_prop: 0.04 }
            },
            "141-280": {
                "PM-L":  { inducido_factor_base: 0.20, privado_prop: 0.55, publico_prop: 0.19, peaton_prop: 0.12, ciclo_prop: 0.03 },
                "PMd-L": { inducido_factor_base: 0.20, privado_prop: 0.55, publico_prop: 0.19, peaton_prop: 0.12, ciclo_prop: 0.03 },
                "PT-L":  { inducido_formula: (sp) => 2 + (0.005 * (sp - 140)), privado_prop: 0.55, publico_prop: 0.19, peaton_prop: 0.12, ciclo_prop: 0.03 },
                "PMd-F": { inducido_factor_base: 0.20, privado_prop: 0.55, publico_prop: 0.19, peaton_prop: 0.12, ciclo_prop: 0.03 },
                "PT-F":  { inducido_factor_base: 0.20, privado_prop: 0.55, publico_prop: 0.19, peaton_prop: 0.12, ciclo_prop: 0.03 }
            },
            "280+": {
                "PM-L":  { inducido_factor_base: 1, privado_prop: 0.32, publico_prop: 0.08, peaton_prop: 0.07, ciclo_prop: 0.01 },
                "PMd-L": { inducido_factor_base: 1, privado_prop: 0.32, publico_prop: 0.08, peaton_prop: 0.07, ciclo_prop: 0.01 },
                "PT-L":  { inducido_formula: (sp) => 1, privado_prop: 1.62, publico_prop: 0.08, peaton_prop: 0.07, ciclo_prop: 0.05 },
                "PMd-F": { inducido_factor_base: 1, privado_prop: 0.32, publico_prop: 0.08, peaton_prop: 0.32, ciclo_prop: 0.01 },
                "PT-F":  { inducido_factor_base: 1, privado_prop: 0.32, publico_prop: 0.08, peaton_prop: 0.07, ciclo_prop: 0.01 }
            }
        },
        tables_salida: { 
            "0-50": {
                "PM-L":  { inducido_formula: (sp) => 1, privado_prop: 0.35, publico_prop: 0.37, peaton_prop: 0.16, ciclo_prop: 0.05 },
                "PMd-L": { inducido_factor_base: 1, privado_prop: 0.07, publico_prop: 0.07, peaton_prop: 0.03, ciclo_prop: 0.01 },
                "PT-L":  { inducido_factor_base: 1, privado_prop: 0.07, publico_prop: 0.07, peaton_prop: 0.03, ciclo_prop: 0.01 },
                "PMd-F": { inducido_factor_base: 1, privado_prop: 0.07, publico_prop: 0.07, peaton_prop: 0.03, ciclo_prop: 0.01 },
                "PT-F":  { inducido_factor_base: 1, privado_prop: 0.07, publico_prop: 0.07, peaton_prop: 0.03, ciclo_prop: 0.01 }
            },
            "51-60": {
                "PM-L":  { inducido_formula: (sp) => 1.0 + (0.02 * (sp - 50)), privado_prop: 0.40, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 },
                "PMd-L": { inducido_factor_base: 0.20, privado_prop: 0.40, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 },
                "PT-L":  { inducido_factor_base: 0.20, privado_prop: 0.40, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 },
                "PMd-F": { inducido_factor_base: 0.20, privado_prop: 0.40, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 },
                "PT-F":  { inducido_factor_base: 0.20, privado_prop: 0.40, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 }
            },
            "61-140": {
                "PM-L":  { inducido_formula: (sp) => 1.2 + (0.01 * (sp - 60)), privado_prop: 0.45, publico_prop: 0.27, peaton_prop: 0.15, ciclo_prop: 0.04 },
                "PMd-L": { inducido_factor_base: 0.2, privado_prop: 0.45, publico_prop: 0.27, peaton_prop: 0.15, ciclo_prop: 0.04 },
                "PT-L":  { inducido_factor_base: 0.2, privado_prop: 0.45, publico_prop: 0.27, peaton_prop: 0.15, ciclo_prop: 0.04 },
                "PMd-F": { inducido_factor_base: 0.2, privado_prop: 0.45, publico_prop: 0.27, peaton_prop: 0.15, ciclo_prop: 0.04 },
                "PT-F":  { inducido_factor_base: 0.2, privado_prop: 0.45, publico_prop: 0.27, peaton_prop: 0.15, ciclo_prop: 0.04 }
            },
            "141-280": {
                "PM-L":  { inducido_formula: (sp) => 2 + (0.005 * (sp - 140)), privado_prop: 0.55, publico_prop: 0.19, peaton_prop: 0.12, ciclo_prop: 0.03 },
                "PMd-L": { inducido_factor_base: 0.20, privado_prop: 0.55, publico_prop: 0.19, peaton_prop: 0.12, ciclo_prop: 0.03 },
                "PT-L":  { inducido_factor_base: 0.20, privado_prop: 0.55, publico_prop: 0.19, peaton_prop: 0.12, ciclo_prop: 0.03 },
                "PMd-F": { inducido_factor_base: 0.20, privado_prop: 0.55, publico_prop: 0.19, peaton_prop: 0.12, ciclo_prop: 0.03 },
                "PT-F":  { inducido_factor_base: 0.20, privado_prop: 0.55, publico_prop: 0.19, peaton_prop: 0.12, ciclo_prop: 0.03 }
            },
            "280+": {
                "PM-L":  { inducido_formula: (sp) => 1, privado_prop: 1.62, publico_prop: 0.38, peaton_prop: 0.32, ciclo_prop: 0.05 },
                "PMd-L": { inducido_factor_base: 1, privado_prop: 0.32, publico_prop: 0.08, peaton_prop: 0.07, ciclo_prop: 0.01 },
                "PT-L":  { inducido_factor_base: 1, privado_prop: 0.32, publico_prop: 0.08, peaton_prop: 0.07, ciclo_prop: 0.01 },
                "PMd-F": { inducido_factor_base: 1, privado_prop: 0.32, publico_prop: 0.08, peaton_prop: 0.07, ciclo_prop: 0.01 },
                "PT-F":  { inducido_factor_base: 1, privado_prop: 0.32, publico_prop: 0.08, peaton_prop: 0.07, ciclo_prop: 0.01 }
            }
        },
        getRange: function(sp) {
            if (sp <= 50) return "0-50";
            if (sp <= 60) return "51-60";
            if (sp <= 140) return "61-140";
            if (sp <= 280) return "141-280";
            return "280+";
        },
        calculate: function(inputs) {
            const superficieInputId = generateInputId("Superficie útil construida (m²)");
            const numeroInputId = generateInputId("Número de casas");




            const superficie = parseFloat(inputs[superficieInputId]);
            const numero = parseInt(inputs[numeroInputId]);




            if (isNaN(superficie) || isNaN(numero) || superficie <= 0 || numero <= 0) {
                return { error: "Por favor, ingrese valores numéricos y positivos para Superficie y Número de Casas." };
            }

            const SP = superficie / numero;
            const rango = this.getRange(SP);
            
            const tablaFactoresEntrada = this.tables_entrada[rango];
            const tablaFactoresSalida = this.tables_salida[rango]; 

            if (!tablaFactoresEntrada) {
                return { error: `No se encontró la tabla de factores de ENTRADA para el rango de superficie "${rango}".` };
            }
            if (!tablaFactoresSalida) {
                return { error: `No se encontró la tabla de factores de SALIDA para el rango de superficie "${rango}".` };
            }

            // Orden de las horas para asegurar el cálculo de PT-L primero si las demás dependen de ello
            const horasOrdenadas = ["PM-L", "PMd-L", "PT-L", "PMd-F", "PT-F"];
            
            // --- NUEVA LÓGICA: CALCULAR PT-L PRIMERO PARA ENTRADA Y SALIDA ---
            const factoresPTLEntrada = tablaFactoresEntrada["PT-L"];
            let inducido_PT_L_entrada = factoresPTLEntrada.inducido_formula(SP);

            const factoresPTLSalida = tablaFactoresSalida["PM-L"];
            let inducido_PT_L_salida = factoresPTLSalida.inducido_formula(SP); 

            // --- CÁLCULO DE VIAJES DE ENTRADA ---
            const viajesEntradaCalculados = [];
            horasOrdenadas.forEach(hora => {
                const factores = tablaFactoresEntrada[hora];
                let inducido_hora;

                if (hora === "PT-L") {
                    inducido_hora = inducido_PT_L_entrada; // Ya calculado
                } else {
                    inducido_hora = inducido_PT_L_entrada * factores.inducido_factor_base;
                }
                
                viajesEntradaCalculados.push({
                    hora,
                    privado:  (numero * (inducido_hora * factores.privado_prop)),
                    publico:  (numero * (inducido_hora * factores.publico_prop)),
                    peaton:   (numero * (inducido_hora * factores.peaton_prop)),
                    ciclo:    (numero * (inducido_hora * factores.ciclo_prop)),
                    inducido: (numero * inducido_hora)
                });
            });

            // --- CÁLCULO DE VIAJES DE SALIDA ---
            const viajesSalidaCalculados = [];
            horasOrdenadas.forEach(hora => {
                const factores = tablaFactoresSalida[hora];
                let inducido_hora;

                if (hora === "PM-L") {
                    inducido_hora = inducido_PT_L_salida; // Ya calculado
                } else {
                    inducido_hora = inducido_PT_L_salida * factores.inducido_factor_base;
                }
                
                viajesSalidaCalculados.push({
                    hora,
                    privado:  (numero * (inducido_hora * factores.privado_prop)),
                    publico:  (numero * (inducido_hora * factores.publico_prop)),
                    peaton:   (numero * (inducido_hora * factores.peaton_prop)),
                    ciclo:    (numero * (inducido_hora * factores.ciclo_prop)),
                    inducido: (numero * inducido_hora)
                });
            });

            // --- CÁLCULO DE VIAJES TOTALES ---
            const viajesTotalesCalculados = [];
            for (let i = 0; i < viajesEntradaCalculados.length; i++) {
                const entrada = viajesEntradaCalculados[i];
                const salida = viajesSalidaCalculados[i];
                viajesTotalesCalculados.push({
                    hora: entrada.hora,
                    privado: entrada.privado + salida.privado,
                    publico: entrada.publico + salida.publico,
                    peaton: entrada.peaton + salida.peaton,
                    ciclo: entrada.ciclo + salida.ciclo,
                    inducido: entrada.inducido + salida.inducido,
                });
            }

            // Determinar máximos para IMIV (ahora basados en totales)
            let maxPrivadoTotal = 0;
            let maxOtrosTotal = 0; 

            viajesTotalesCalculados.forEach(viaje => {
                if (viaje.privado > maxPrivadoTotal) {
                    maxPrivadoTotal = viaje.privado;
                }
                const otros = viaje.publico + viaje.peaton + viaje.ciclo;
                if (otros > maxOtrosTotal) {
                    maxOtrosTotal = otros;
                }
            });

            const tipoIMIV_Vehiculos = determinarTipoIMIVVehiculos(maxPrivadoTotal);
            const tipoIMIV_Otros = determinarTipoIMIVOtros(maxOtrosTotal);
            
            const areaDeInfluenciaVehiculos = determinarAreaDeInfluenciaVehiculos(maxPrivadoTotal);
            const areaDeInfluenciaOtros = determinarAreaDeInfluenciaOtros(maxOtrosTotal);


            return {
                numero: numero,
                superficie: SP.toFixed(2),
                SP: SP.toFixed(2),
                rango: rango,
                tablaEntrada: viajesEntradaCalculados,
                tablaSalida: viajesSalidaCalculados,
                tablaTotal: viajesTotalesCalculados,
                maxPrivadoTotal: maxPrivadoTotal,
                maxOtrosTotal: maxOtrosTotal,
                tipoIMIV_Vehiculos: tipoIMIV_Vehiculos,
                tipoIMIV_Otros: tipoIMIV_Otros,
                areaDeInfluenciaVehiculos: areaDeInfluenciaVehiculos, // Propiedad para vehículos
                areaDeInfluenciaOtros: areaDeInfluenciaOtros     
            };
        }
    },    

    "Departamentos": {
        fields: ["Superficie útil construida (m²)", "Número de departamentos"],
        tables_entrada: {
            "0-50": {
                "PM-L":  { inducido_factor_base: 1, privado_prop: 0.06, publico_prop: 0.08, peaton_prop: 0.04, ciclo_prop: 0.01 },
                "PMd-L": { inducido_factor_base: 1, privado_prop: 0.06, publico_prop: 0.08, peaton_prop: 0.04, ciclo_prop: 0.01 },
                "PT-L":  { inducido_formula: (sp) => 1, privado_prop: 0.3, publico_prop: 0.4, peaton_prop: 0.18, ciclo_prop: 0.06 },
                "PMd-F": { inducido_factor_base: 1, privado_prop: 0.06, publico_prop: 0.08, peaton_prop: 0.04, ciclo_prop: 0.01 },
                "PT-F":  { inducido_factor_base: 1, privado_prop: 0.06, publico_prop: 0.08, peaton_prop: 0.04, ciclo_prop: 0.01 }
            },
            "51-60": {
                "PM-L":  { inducido_factor_base: 0.2, privado_prop: 0.35, publico_prop: 0.35, peaton_prop: 0.18, ciclo_prop: 0.05 },
                "PMd-L": { inducido_factor_base: 0.2, privado_prop: 0.35, publico_prop: 0.35, peaton_prop: 0.18, ciclo_prop: 0.05  },
                "PT-L":  { inducido_formula: (sp) => 1 + (0.02 * (sp - 50)), privado_prop: 0.35, publico_prop: 0.35, peaton_prop: 0.18, ciclo_prop: 0.05  },
                "PMd-F": { inducido_factor_base: 0.2, privado_prop: 0.35, publico_prop: 0.35, peaton_prop: 0.18, ciclo_prop: 0.05 },
                "PT-F":  { inducido_factor_base: 0.2, privado_prop: 0.35, publico_prop: 0.35, peaton_prop: 0.18, ciclo_prop: 0.05  }
            },
            "61-140": {
                "PM-L":  { inducido_factor_base: 0.2, privado_prop: 0.4, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 },
                "PMd-L": { inducido_factor_base: 0.2, privado_prop: 0.4, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04},
                "PT-L":  { inducido_formula: (sp) => 1.2 + (0.01 * (sp - 60)), privado_prop: 0.4, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 },
                "PMd-F": { inducido_factor_base: 0.2, privado_prop: 0.4, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 },
                "PT-F":  { inducido_factor_base: 0.2, privado_prop: 0.4, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 }
            },
            "141-280": {
                "PM-L":  { inducido_factor_base: 0.2, privado_prop: 0.5, publico_prop: 0.24, peaton_prop: 0.13, ciclo_prop: 0.03 },
                "PMd-L": { inducido_factor_base: 0.2, privado_prop: 0.5, publico_prop: 0.24, peaton_prop: 0.13, ciclo_prop: 0.03},
                "PT-L":  { inducido_formula: (sp) => 2 + (0.005 * (sp - 140)), privado_prop: 0.5, publico_prop: 0.24, peaton_prop: 0.13, ciclo_prop: 0.03 },
                "PMd-F": { inducido_factor_base: 0.2, privado_prop: 0.5, publico_prop: 0.24, peaton_prop: 0.13, ciclo_prop: 0.03 },
                "PT-F":  { inducido_factor_base: 0.2, privado_prop: 0.5, publico_prop: 0.24, peaton_prop: 0.13, ciclo_prop: 0.03 }
            },
            "280+": {
                "PM-L":  { inducido_factor_base: 1, privado_prop: 0.32, publico_prop: 0.08, peaton_prop: 0.07, ciclo_prop: 0.01 },
                "PMd-L": { inducido_factor_base: 1, privado_prop: 0.32, publico_prop: 0.08, peaton_prop: 0.07, ciclo_prop: 0.01},
                "PT-L":  { inducido_formula: (sp) => 1, privado_prop: 1.62, publico_prop: 0.38, peaton_prop: 0.32, ciclo_prop: 0.05 },
                "PMd-F": { inducido_factor_base: 1, privado_prop: 0.32, publico_prop: 0.08, peaton_prop: 0.07, ciclo_prop: 0.01 },
                "PT-F":  { inducido_factor_base: 1, privado_prop: 0.32, publico_prop: 0.08, peaton_prop: 0.07, ciclo_prop: 0.01 }
            }
        },
        tables_salida: { // <-- ACTUALIZADA CON LOS DATOS DE LAS FOTOS
            "0-50": {
                "PM-L":  { inducido_formula: (sp) => 1, privado_prop: 0.3, publico_prop: 0.4, peaton_prop: 0.18, ciclo_prop: 0.06 },
                "PMd-L": { inducido_factor_base: 1, privado_prop: 0.06, publico_prop: 0.08, peaton_prop: 0.04, ciclo_prop: 0.01 },
                "PT-L":  { inducido_factor_base: 1, privado_prop: 0.06, publico_prop: 0.08, peaton_prop: 0.04, ciclo_prop: 0.01 },
                "PMd-F": { inducido_factor_base: 1, privado_prop: 0.06, publico_prop: 0.08, peaton_prop: 0.04, ciclo_prop: 0.01 },
                "PT-F":  { inducido_factor_base: 1, privado_prop: 0.06, publico_prop: 0.08, peaton_prop: 0.04, ciclo_prop: 0.01}
            },
            "51-60": {
                "PM-L":  { inducido_formula: (sp) => 1.0 + (0.02 * (sp - 50)), privado_prop: 0.35, publico_prop: 0.35, peaton_prop: 0.18, ciclo_prop: 0.05 },
                "PMd-L": { inducido_factor_base: 0.20, privado_prop: 0.35, publico_prop: 0.35, peaton_prop: 0.18, ciclo_prop: 0.05 },
                "PT-L":  { inducido_factor_base: 0.20, privado_prop: 0.35, publico_prop: 0.35, peaton_prop: 0.18, ciclo_prop: 0.05 },
                "PMd-F": { inducido_factor_base: 0.20, privado_prop: 0.35, publico_prop: 0.35, peaton_prop: 0.18, ciclo_prop: 0.05 },
                "PT-F":  { inducido_factor_base: 0.20, privado_prop: 0.35, publico_prop: 0.35, peaton_prop: 0.18, ciclo_prop: 0.05 }
            },
            "61-140": {
                "PM-L":  { inducido_formula: (sp) => 1.2 + (0.01 * (sp - 60)), privado_prop: 0.4, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 },
                "PMd-L": { inducido_factor_base: 0.2, privado_prop: 0.4, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 },
                "PT-L":  { inducido_factor_base: 0.2, privado_prop: 0.4, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 },
                "PMd-F": { inducido_factor_base: 0.2, privado_prop: 0.4, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 },
                "PT-F":  { inducido_factor_base: 0.2, privado_prop: 0.4, publico_prop: 0.32, peaton_prop: 0.16, ciclo_prop: 0.04 }
            },
            "141-280": {
                "PM-L":  { inducido_formula: (sp) => 2 + (0.005 * (sp - 140)), privado_prop: 0.5, publico_prop: 0.24, peaton_prop: 0.13, ciclo_prop: 0.03 },
                "PMd-L": { inducido_factor_base: 0.20, privado_prop: 0.5, publico_prop: 0.24, peaton_prop: 0.13, ciclo_prop: 0.03 },
                "PT-L":  { inducido_factor_base: 0.20, privado_prop: 0.5, publico_prop: 0.24, peaton_prop: 0.13, ciclo_prop: 0.03 },
                "PMd-F": { inducido_factor_base: 0.20, privado_prop: 0.5, publico_prop: 0.24, peaton_prop: 0.13, ciclo_prop: 0.03 },
                "PT-F":  { inducido_factor_base: 0.20, privado_prop: 0.5, publico_prop: 0.24, peaton_prop: 0.13, ciclo_prop: 0.03 }
            },
            "280+": {
                "PM-L":  { inducido_formula: (sp) => 1, privado_prop: 1.62, publico_prop: 0.38, peaton_prop: 0.32, ciclo_prop: 0.05 },
                "PMd-L": { inducido_factor_base: 1, privado_prop: 0.32, publico_prop: 0.08, peaton_prop: 0.07, ciclo_prop: 0.01 },
                "PT-L":  { inducido_factor_base: 1, privado_prop: 0.32, publico_prop: 0.08, peaton_prop: 0.07, ciclo_prop: 0.01 },
                "PMd-F": { inducido_factor_base: 1, privado_prop: 0.32, publico_prop: 0.08, peaton_prop: 0.07, ciclo_prop: 0.01 },
                "PT-F":  { inducido_factor_base: 1, privado_prop: 0.32, publico_prop: 0.08, peaton_prop: 0.07, ciclo_prop: 0.01 }
            }
        },
        getRange: function(sp) {
            if (sp <= 50) return "0-50";
            if (sp <= 60) return "51-60";
            if (sp <= 140) return "61-140";
            if (sp <= 280) return "141-280";
            return "280+";
        },
        calculate: function(inputs) {
            const superficieInputId = generateInputId("Superficie útil construida (m²)");
            const numeroInputId = generateInputId("Número de departamentos");

            const superficie = parseFloat(inputs[superficieInputId]);
            const numero = parseInt(inputs[numeroInputId]);

            if (isNaN(superficie) || isNaN(numero) || superficie <= 0 || numero <= 0) {
                return { error: "Por favor, ingrese valores numéricos y positivos para Superficie y Número de Departamentos." };
            }

            const SP = superficie / numero;
            const rango = this.getRange(SP);
            
            const tablaFactoresEntrada = this.tables_entrada[rango];
            const tablaFactoresSalida = this.tables_salida[rango];

            if (!tablaFactoresEntrada) {
                return { error: `No se encontró la tabla de factores de ENTRADA para el rango de superficie "${rango}".` };
            }
            if (!tablaFactoresSalida) {
                return { error: `No se encontró la tabla de factores de SALIDA para el rango de superficie "${rango}".` };
            }

            const horasOrdenadas = ["PM-L", "PMd-L", "PT-L", "PMd-F", "PT-F"];
            
            // --- CÁLCULO PARA ENTRADA ---
            const factoresPTLEntrada = tablaFactoresEntrada["PT-L"];
            let inducido_PT_L_entrada = factoresPTLEntrada.inducido_formula(SP);

            const viajesEntradaCalculados = [];
            horasOrdenadas.forEach(hora => {
                const factores = tablaFactoresEntrada[hora];
                let inducido_hora;

                if (hora === "PT-L") {
                    inducido_hora = inducido_PT_L_entrada;
                } else {
                    inducido_hora = inducido_PT_L_entrada * factores.inducido_factor_base;
                }
                
                viajesEntradaCalculados.push({
                    hora,
                    privado:  (numero * (inducido_hora * factores.privado_prop)),
                    publico:  (numero * (inducido_hora * factores.publico_prop)),
                    peaton:   (numero * (inducido_hora * factores.peaton_prop)),
                    ciclo:    (numero * (inducido_hora * factores.ciclo_prop)),
                    inducido: (numero * inducido_hora)
                });
            });

            // --- CÁLCULO PARA SALIDA (AHORA USANDO LOS DATOS CORRECTOS DE SALIDA) ---
            const factoresPTLSalida = tablaFactoresSalida["PM-L"]; 
            let inducido_PT_L_salida = factoresPTLSalida.inducido_formula(SP);

            const viajesSalidaCalculados = [];
            horasOrdenadas.forEach(hora => {
                const factores = tablaFactoresSalida[hora];
                let inducido_hora;

                if (hora === "PM-L") {
                    inducido_hora = inducido_PT_L_salida;
                } else {
                    inducido_hora = inducido_PT_L_salida * factores.inducido_factor_base;
                }
                
                viajesSalidaCalculados.push({
                    hora,
                    privado:  (numero * (inducido_hora * factores.privado_prop)),
                    publico:  (numero * (inducido_hora * factores.publico_prop)),
                    peaton:   (numero * (inducido_hora * factores.peaton_prop)),
                    ciclo:    (numero * (inducido_hora * factores.ciclo_prop)),
                    inducido: (numero * inducido_hora)
                });
            });

            // --- CÁLCULO DE VIAJES TOTALES ---
            const viajesTotalesCalculados = [];
            for (let i = 0; i < viajesEntradaCalculados.length; i++) {
                const entrada = viajesEntradaCalculados[i];
                const salida = viajesSalidaCalculados[i];
                viajesTotalesCalculados.push({
                    hora: entrada.hora,
                    privado: entrada.privado + salida.privado,
                    publico: entrada.publico + salida.publico,
                    peaton: entrada.peaton + salida.peaton,
                    ciclo: entrada.ciclo + salida.ciclo,
                    inducido: entrada.inducido + salida.inducido,
                });
            }

            let maxPrivadoTotal = 0;
            let maxOtrosTotal = 0;

            viajesTotalesCalculados.forEach(viaje => {
                if (viaje.privado > maxPrivadoTotal) {
                    maxPrivadoTotal = viaje.privado;
                }
                const otros = viaje.publico + viaje.peaton + viaje.ciclo;
                if (otros > maxOtrosTotal) {
                    maxOtrosTotal = otros;
                }
            });

            const tipoIMIV_Vehiculos = determinarTipoIMIVVehiculos(maxPrivadoTotal);
            const tipoIMIV_Otros = determinarTipoIMIVOtros(maxOtrosTotal);

            const areaDeInfluenciaVehiculos = determinarAreaDeInfluenciaVehiculos(maxPrivadoTotal);
            const areaDeInfluenciaOtros = determinarAreaDeInfluenciaOtros(maxOtrosTotal);


            return {
                numero: numero,
                superficie: SP.toFixed(2),
                SP: SP.toFixed(2),
                rango: rango,
                tablaEntrada: viajesEntradaCalculados,
                tablaSalida: viajesSalidaCalculados,
                tablaTotal: viajesTotalesCalculados,
                maxPrivadoTotal: maxPrivadoTotal,
                maxOtrosTotal: maxOtrosTotal,
                tipoIMIV_Vehiculos: tipoIMIV_Vehiculos,
                tipoIMIV_Otros: tipoIMIV_Otros,
                areaDeInfluenciaVehiculos: areaDeInfluenciaVehiculos, // Propiedad para vehículos
                areaDeInfluenciaOtros: areaDeInfluenciaOtros               
            };
        }
    },

    "Residencial de Sistema de Atención a la Niñez y Adolecencia": {
        fields: ["Número de habitaciones"],
        tables_entrada: {
            "default": { // No hay rangos por superficie, por lo que usamos un "default"
                "PM-L":  { privado: 0.06, publico: 0.08, peaton: 0.08, ciclo: 0.01 },
                "PMd-L": { privado: 0.06, publico: 0.08, peaton: 0.08, ciclo: 0.01 },
                "PT-L":  { privado: 0.04, publico: 0.05, peaton: 0.05, ciclo: 0.01 },
                "PMd-F": { privado: 0.04, publico: 0.05, peaton: 0.05, ciclo: 0.01 },
                "PT-F":  { privado: 0.04, publico: 0.05, peaton: 0.05, ciclo: 0.01 }
            }
        },
        tables_salida: {
            "default": { // No hay rangos por superficie, por lo que usamos un "default"
                "PM-L":  { privado: 0.02, publico: 0.02, peaton: 0.02, ciclo: 0.01 },
                "PMd-L": { privado: 0.06, publico: 0.08, peaton: 0.08, ciclo: 0.01 },
                "PT-L":  { privado: 0.12, publico: 0.15, peaton: 0.15, ciclo: 0.02 },
                "PMd-F": { privado: 0.04, publico: 0.05, peaton: 0.05, ciclo: 0.01 },
                "PT-F":  { privado: 0.04, publico: 0.05, peaton: 0.05, ciclo: 0.01 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Número de habitaciones");
            let numHabitaciones = parseFloat(inputs[_inputId]);
            if (isNaN(numHabitaciones) || numHabitaciones <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, numHabitaciones, {numHabitaciones});
        }
    },

    // NUEVA ENTRADA: Residencial Estudiantes
    "Residencial Estudiantes": {
        fields: ["Número de habitaciones"],
        tables_entrada: {
            "default": {
                // *** MARCADORES DE POSICIÓN - REEMPLAZAR CON VALORES REALES DE LA TABLA ***
                "PM-L":  { privado: 0.02, publico: 0.04, peaton: 0.04, ciclo: 0.01 },
                "PMd-L": { privado: 0.03, publico: 0.05, peaton: 0.05, ciclo: 0.01 },
                "PT-L":  { privado: 0.06, publico: 0.12, peaton: 0.12, ciclo: 0.01 },
                "PMd-F": { privado: 0.03, publico: 0.05, peaton: 0.05, ciclo: 0.01 },
                "PT-F":  { privado: 0.03, publico: 0.05, peaton: 0.05, ciclo: 0.01 }
            }
        },
        tables_salida: {
            "default": {
                // *** MARCADORES DE POSICIÓN - REEMPLAZAR CON VALORES REALES DE LA TABLA ***
                "PM-L":  { privado: 0.09, publico: 0.16, peaton: 0.16, ciclo: 0.02 },
                "PMd-L": { privado: 0.03, publico: 0.05, peaton: 0.05, ciclo: 0.01 },
                "PT-L":  { privado: 0.02, publico: 0.03, peaton: 0.03, ciclo: 0.01 },
                "PMd-F": { privado: 0.03, publico: 0.05, peaton: 0.05, ciclo: 0.01 },
                "PT-F":  { privado: 0.03, publico: 0.05, peaton: 0.05, ciclo: 0.01 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Número de habitaciones");
            let numHabitaciones = parseFloat(inputs[_inputId]);
            if (isNaN(numHabitaciones) || numHabitaciones <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, numHabitaciones, {numHabitaciones});
        }
    },

    // NUEVA ENTRADA: Residencial Adultos Mayores
    "Residencial Adultos Mayores": {
        fields: ["Número de habitaciones"],
        tables_entrada: {
            "default": {
                // *** MARCADORES DE POSICIÓN - REEMPLAZAR CON VALORES REALES DE LA TABLA ***
                "PM-L":  { privado: 0.06, publico: 0.08, peaton: 0.08, ciclo: 0.01 },
                "PMd-L": { privado: 0.04, publico: 0.05, peaton: 0.05, ciclo: 0.01 },
                "PT-L":  { privado: 0.02, publico: 0.03, peaton: 0.03, ciclo: 0.01 },
                "PMd-F": { privado: 0.12, publico: 0.15, peaton: 0.15, ciclo: 0.02 },
                "PT-F":  { privado: 0.02, publico: 0.02, peaton: 0.02, ciclo: 0.01 }
            }
        },
        tables_salida: {
            "default": {
                // *** MARCADORES DE POSICIÓN - REEMPLAZAR CON VALORES REALES DE LA TABLA ***
                "PM-L":  { privado: 0.02, publico: 0.02, peaton: 0.02, ciclo: 0.01 },
                "PMd-L": { privado: 0.04, publico: 0.05, peaton: 0.05, ciclo: 0.01 },
                "PT-L":  { privado: 0.10, publico: 0.12, peaton: 0.12, ciclo: 0.01 },
                "PMd-F": { privado: 0.04, publico: 0.05, peaton: 0.05, ciclo: 0.01 },
                "PT-F":  { privado: 0.06, publico: 0.08, peaton: 0.08, ciclo: 0.01 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Número de habitaciones");
            let numHabitaciones = parseFloat(inputs[_inputId]);
            if (isNaN(numHabitaciones) || numHabitaciones <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, numHabitaciones, {numHabitaciones});
        }
    },
    // NUEVA ENTRADA: Hoteles
    "Hoteles": {
        fields: ["Número de habitaciones"], 
        tables_entrada: {
            "default": { 
                "PM-L":  { privado: 0.18, publico: 0.48, peaton: 0.57, ciclo: 0.01 },
                "PMd-L": { privado: 0.08, publico: 0.2, peaton: 0.24, ciclo: 0.01 },
                "PT-L":  { privado: 0.06, publico: 0.81, peaton: 0.19, ciclo: 0.01 },
                "PMd-F": { privado: 0.08, publico: 0.4, peaton: 0.24, ciclo: 0.01 },
                "PT-F":  { privado: 0.08, publico: 0.4, peaton: 0.24, ciclo: 0.01 }
            }
        },
        tables_salida: {
            "default": { 
                "PM-L":  { privado: 0.05, publico: 0.12, peaton: 0.14, ciclo: 0.01 },
                "PMd-L": { privado: 0.08, publico: 0.2, peaton: 0.24, ciclo: 0.01 },
                "PT-L":  { privado: 0.25, publico: 0.65, peaton: 0.76, ciclo: 0.01 },
                "PMd-F": { privado: 0.08, publico: 0.2, peaton: 0.24, ciclo: 0.01 },
                "PT-F":  { privado: 0.08, publico: 0.2, peaton: 0.24, ciclo: 0.01 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Número de habitaciones");
            let numHabitaciones = parseFloat(inputs[_inputId]);
            if (isNaN(numHabitaciones) || numHabitaciones <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, numHabitaciones, {numHabitaciones});
        }
    },
        // NUEVA ENTRADA: Centros de Investigación
    "Centro de investigación, desarrollo o innovación científica": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { // No hay rangos por superficie específicos en la tabla para esto
                "PM-L":  { privado: 0.84, publico: 0.57, peaton: 0.43, ciclo: 0.04 },
                "PMd-L": { privado: 0.17, publico: 0.12, peaton: 0.09, ciclo: 0.01 },
                "PT-L":  { privado: 0.13, publico: 0.09, peaton: 0.07, ciclo: 0.01 },
                "PMd-F": { privado: 0.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PT-F":  { privado: 0.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 }
            }
        },
        tables_salida: {
            "default": { // No hay rangos por superficie específicos en la tabla para esto
                "PM-L":  { privado: 0.17, publico: 0.12, peaton: 0.09, ciclo: 0.01 },
                "PMd-L":  { privado: 0.13, publico: 0.09, peaton: 0.07, ciclo: 0.01 },
                "PT-L":  { privado: 0.75, publico: 0.51, peaton: 0.38, ciclo: 0.01 },
                "PMd-F": { privado: 0.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PT-F":  { privado: 0.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
        // NUEVA ENTRADA: Centro Comercial
    "Centro Comercial": {
        fields: ["Superficie edificada (m²)", "Escala"], // Incluye "Escala" como campo de selección
        tables_entrada: {
            "Mayor": { // Tabla de ENTRADA para Centro Comercial de Escala Mayor
                "PM-L":  { privado: 0.1, publico: 0.15, peaton: 0.06, ciclo: 0.02 },
                "PMd-L": { privado: 0.7, publico: 0.44, peaton: 0.4, ciclo: 0.06 },
                "PT-L":  { privado: 1.4, publico: 0.68, peaton: 0.48, ciclo: 0.08 },
                "PMd-F": { privado: 1.1, publico: 0.52, peaton: 0.3, ciclo: 0.06 },
                "PT-F":  { privado: 1.1, publico: 0.52, peaton: 0.3, ciclo: 0.06 }
            },
            "Mediano": { // Tabla de ENTRADA para Centro Comercial de Escala Mediana
                "PM-L":  { privado: 0.12, publico: 0.19, peaton: 0.07, ciclo: 0.02 },
                "PMd-L": { privado: 0.84, publico: 0.52, peaton: 0.48, ciclo: 0.07 },
                "PT-L":  { privado: 1.68, publico: 0.80, peaton: 0.6, ciclo: 0.1 },
                "PMd-F": { privado: 1.32, publico: 0.64, peaton: 0.34, ciclo: 0.07 },
                "PT-F":  { privado: 1.32, publico: 0.64, peaton: 0.34, ciclo: 0.07 }
            }
        },
        tables_salida: {
            // Utilizando los mismos valores de entrada para las tablas de salida, como se solicitó
            "Mayor": { // Tabla de SALIDA para Centro Comercial de Escala Mayor
                "PM-L":  { privado: 0.1, publico: 0.15, peaton: 0.06, ciclo: 0.02 },
                "PMd-L": { privado: 0.7, publico: 0.44, peaton: 0.4, ciclo: 0.06 },
                "PT-L":  { privado: 1.4, publico: 0.68, peaton: 0.48, ciclo: 0.08 },
                "PMd-F": { privado: 1.1, publico: 0.52, peaton: 0.3, ciclo: 0.06 },
                "PT-F":  { privado: 1.1, publico: 0.52, peaton: 0.3, ciclo: 0.06 }
            },
            "Mediano": { // Tabla de ENTRADA para Centro Comercial de Escala Mediana
                "PM-L":  { privado: 0.12, publico: 0.19, peaton: 0.07, ciclo: 0.02 },
                "PMd-L": { privado: 0.84, publico: 0.52, peaton: 0.48, ciclo: 0.07 },
                "PT-L":  { privado: 1.68, publico: 0.80, peaton: 0.6, ciclo: 0.1 },
                "PMd-F": { privado: 1.32, publico: 0.64, peaton: 0.34, ciclo: 0.07 },
                "PT-F":  { privado: 1.32, publico: 0.64, peaton: 0.34, ciclo: 0.07 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            const _escalaId = generateInputId("Escala");
            const escala = inputs[_escalaId];
            if (!escala || escala === "Seleccionar") return { error: "Por favor, seleccione una escala." };
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada[escala];
            const _tablaS = this.tables_salida[escala];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, escala, superficieRaw: superficie * 100});
        }
    },

    // NUEVA ENTRADA: Supermercados-Locales Comerciales
    "Supermercados": {
        fields: ["Superficie edificada (m²)", "Escala"], // Incluye "Escala" como campo de selección
        tables_entrada: {
            "Mayor": { // Tabla de ENTRADA para Supermercados de Escala Mayor 
                "PM-L":  { privado: 0.38, publico: 0.06, peaton: 0.31, ciclo: 0.03 },
                "PMd-L": { privado: 1.5, publico: 0.23, peaton: 1.24, ciclo: 0.11 },
                "PT-L":  { privado: 2.5, publico: 0.59, peaton: 2.26, ciclo: 0.09 },
                "PMd-F": { privado: 2.5, publico: 0.38, peaton: 2.07, ciclo: 0.18 },
                "PT-F":  { privado: 2.3, publico: 0.42, peaton: 2.13, ciclo: 0.03 }
            },
            "Mediano": { // Tabla de ENTRADA para Supermercados de Escala Mediana
                "PM-L":  { privado: 0.45, publico: 0.07, peaton: 0.37, ciclo: 0.03 },
                "PMd-L": { privado: 1.8, publico: 0.28, peaton: 1.49, ciclo: 0.13 },
                "PT-L":  { privado: 3.0, publico: 0.7, peaton: 2.71, ciclo: 0.11 },
                "PMd-F": { privado: 3.0, publico: 0.46, peaton: 2.49, ciclo: 0.21 },
                "PT-F":  { privado: 2.8, publico: 0.51, peaton: 2.59, ciclo: 0.04 }
            }
        },
        tables_salida: {
            // Mismos valores de entrada para las tablas de salida, como se solicitó
            "Mayor": { // Tabla de SALIDA para Supermercados de Escala Mayor
                "PM-L":  { privado: 0.38, publico: 0.06, peaton: 0.31, ciclo: 0.03 },
                "PMd-L": { privado: 1.5, publico: 0.23, peaton: 1.24, ciclo: 0.11 },
                "PT-L":  { privado: 2.5, publico: 0.59, peaton: 2.26, ciclo: 0.09 },
                "PMd-F": { privado: 2.5, publico: 0.38, peaton: 2.07, ciclo: 0.18 },
                "PT-F":  { privado: 2.3, publico: 0.42, peaton: 2.13, ciclo: 0.03 }
            },
            "Mediano": { // Tabla de ENTRADA para Supermercados de Escala Mediana 
                "PM-L":  { privado: 0.45, publico: 0.07, peaton: 0.37, ciclo: 0.03 },
                "PMd-L": { privado: 1.8, publico: 0.28, peaton: 1.49, ciclo: 0.13 },
                "PT-L":  { privado: 3.0, publico: 0.7, peaton: 2.71, ciclo: 0.11 },
                "PMd-F": { privado: 3.0, publico: 0.46, peaton: 2.49, ciclo: 0.21 },
                "PT-F":  { privado: 2.8, publico: 0.51, peaton: 2.59, ciclo: 0.04 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            const _escalaId = generateInputId("Escala");
            const escala = inputs[_escalaId];
            if (!escala || escala === "Seleccionar") return { error: "Por favor, seleccione una escala." };
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada[escala];
            const _tablaS = this.tables_salida[escala];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, escala, superficieRaw: superficie * 100});
        }
    }, 

    // NUEVA ENTRADA: Supermercados-Locales Comerciales
    "Locales Comerciales": {
        fields: ["Superficie edificada (m²)", "Escala del Proyecto"], // Incluye "Escala" como campo de selección
        tables_entrada: {
            "Mayor": { // Tabla de ENTRADA para Supermercados de Escala Mayor 
                "PM-L":  { privado: 0.38, publico: 0.06, peaton: 0.31, ciclo: 0.03 },
                "PMd-L": { privado: 1.5, publico: 0.23, peaton: 1.24, ciclo: 0.11 },
                "PT-L":  { privado: 2.5, publico: 0.59, peaton: 2.26, ciclo: 0.09 },
                "PMd-F": { privado: 2.5, publico: 0.38, peaton: 2.07, ciclo: 0.18 },
                "PT-F":  { privado: 2.3, publico: 0.42, peaton: 2.13, ciclo: 0.03 }
            },
            "Mediano": { // Tabla de ENTRADA para Supermercados de Escala Mediana
                "PM-L":  { privado: 0.45, publico: 0.07, peaton: 0.37, ciclo: 0.03 },
                "PMd-L": { privado: 1.8, publico: 0.28, peaton: 1.49, ciclo: 0.13 },
                "PT-L":  { privado: 3.0, publico: 0.7, peaton: 2.71, ciclo: 0.11 },
                "PMd-F": { privado: 3.0, publico: 0.46, peaton: 2.49, ciclo: 0.21 },
                "PT-F":  { privado: 2.8, publico: 0.51, peaton: 2.59, ciclo: 0.04 }
            },
            "Menor-Básico": { // Tabla de ENTRADA para Supermercados de Escala Menor-Básico 
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.0 },
                "PMd-L": { privado: 1.8, publico: 0.28, peaton: 1.49, ciclo: 0.13 },
                "PT-L":  { privado: 3.0, publico: 0.7, peaton: 2.71, ciclo: 0.11 },
                "PMd-F": { privado: 3.0, publico: 0.46, peaton: 2.49, ciclo: 0.21 },
                "PT-F":  { privado: 2.8, publico: 0.51, peaton: 2.59, ciclo: 0.04 }
            }
        },
        tables_salida: {
            // Mismos valores de entrada para las tablas de salida, como se solicitó
            "Mayor": { // Tabla de SALIDA para Supermercados de Escala Mayor
                "PM-L":  { privado: 0.38, publico: 0.06, peaton: 0.31, ciclo: 0.03 },
                "PMd-L": { privado: 1.5, publico: 0.23, peaton: 1.24, ciclo: 0.11 },
                "PT-L":  { privado: 2.5, publico: 0.59, peaton: 2.26, ciclo: 0.09 },
                "PMd-F": { privado: 2.5, publico: 0.38, peaton: 2.07, ciclo: 0.18 },
                "PT-F":  { privado: 2.3, publico: 0.42, peaton: 2.13, ciclo: 0.03 }
            },
            "Mediano": { // Tabla de ENTRADA para Supermercados de Escala Mediana 
                "PM-L":  { privado: 0.45, publico: 0.07, peaton: 0.37, ciclo: 0.03 },
                "PMd-L": { privado: 1.8, publico: 0.28, peaton: 1.49, ciclo: 0.13 },
                "PT-L":  { privado: 3.0, publico: 0.7, peaton: 2.71, ciclo: 0.11 },
                "PMd-F": { privado: 3.0, publico: 0.46, peaton: 2.49, ciclo: 0.21 },
                "PT-F":  { privado: 2.8, publico: 0.51, peaton: 2.59, ciclo: 0.04 }
            },
            "Menor-Básico": { // Tabla de ENTRADA para Supermercados de Escala Menor-Básico 
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.0 },
                "PMd-L": { privado: 1.8, publico: 0.28, peaton: 1.49, ciclo: 0.13 },
                "PT-L":  { privado: 3.0, publico: 0.7, peaton: 2.71, ciclo: 0.11 },
                "PMd-F": { privado: 3.0, publico: 0.46, peaton: 2.49, ciclo: 0.21 },
                "PT-F":  { privado: 2.8, publico: 0.51, peaton: 2.59, ciclo: 0.04 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            const _escalaId = generateInputId("Escala del Proyecto");
            const escala = inputs[_escalaId];
            if (!escala || escala === "Seleccionar") return { error: "Por favor, seleccione una escala." };
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada[escala];
            const _tablaS = this.tables_salida[escala];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, escala, superficieRaw: superficie * 100});
        }
    }, 
    // NUEVA ENTRADA: Restaurant-Bar
    "Restaurant-Bar": {
        fields: ["Superficie edificada (m²)"], // Solo requiere superficie, no tiene escala
        tables_entrada: {
            "default": { // No hay escalas, se usa una tabla "default"
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.0 },
                "PMd-L": { privado: 0.17, publico: 0.43, peaton: 0.5, ciclo: 0.05 },
                "PT-L":  { privado: 0.33, publico: 0.85, peaton: 1.0, ciclo: 0.1 },
                "PMd-F": { privado: 0.25, publico: 0.64, peaton: 0.75, ciclo: 0.08 },
                "PT-F":  { privado: 0.17, publico: 0.43, peaton: 0.5, ciclo: 0.05 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida, como se solicitó
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.0 },
                "PMd-L": { privado: 0.59, publico: 0.28, peaton: 0.97, ciclo: 0.03 },
                "PT-L":  { privado: 1.19, publico: 0.29, peaton: 2.79, ciclo: 0.12 },
                "PMd-F": { privado: 0.59, publico: 0.28, peaton: 0.97, ciclo: 0.03},
                "PT-F":  { privado: 0.8, publico: 0.42, peaton: 1.29, ciclo: 0.03 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
    // NUEVA ENTRADA: Estación de Servicio
    "Estación de Servicio": {
        fields: ["Número de dispensadores"], // Utiliza 'Número de dispensadores'
        tables_entrada: {
            "default": { // No tiene escalas
                "PM-L":  { privado: 2.6, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PMd-L": { privado: 1.74, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-L":  { privado: 3.47, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PMd-F": { privado: 1.74, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 1.74, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 2.6, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PMd-L": { privado: 1.74, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-L":  { privado: 3.47, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PMd-F": { privado: 1.74, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 1.74, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Número de dispensadores");
            let numDispensadores = parseFloat(inputs[_inputId]);
            if (isNaN(numDispensadores) || numDispensadores <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, numDispensadores, {numDispensadores});
        }
    },
    // NUEVA ENTRADA: Centro Servicio Automotor
    "Centro Servicio Automotor": {
        fields: ["Superficie edificada (m²)"], // Utiliza 'Superficie edificada (m²)'
        tables_entrada: {
            "default": { // No tiene escalas
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PMd-L": { privado: 0.63, publico: 0.48, peaton: 0.16, ciclo: 0.02 },
                "PT-L":  { privado: 0.85, publico: 0.64, peaton: 0.21, ciclo: 0.02 },
                "PMd-F": { privado: 0.43, publico: 0.32, peaton: 0.11, ciclo: 0.01 },  
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PMd-L": { privado: 0.63, publico: 0.48, peaton: 0.16, ciclo: 0.02 },
                "PT-L":  { privado: 0.85, publico: 0.64, peaton: 0.21, ciclo: 0.02 },
                "PMd-F": { privado: 0.43, publico: 0.32, peaton: 0.11, ciclo: 0.01 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
    // NUEVA ENTRADA: Otro Equipamiento (Comercial)
    "Otro Equipamiento": {
        fields: ["Superficie edificada (m²)", "Escala de Proyecto"], 
        tables_entrada: {
            "Mayor": { // Tabla de ENTRADA para Otro Equipamiento - Mayor 
                "PM-L":  { privado: 0.38, publico: 0.06, peaton: 0.31, ciclo: 0.03 },
                "PMd-L": { privado: 1.5, publico: 0.23, peaton: 1.24, ciclo: 0.11 },
                "PT-L":  { privado: 2.5, publico: 0.59, peaton: 2.26, ciclo: 0.09 },
                "PMd-F": { privado: 2.5, publico: 0.38, peaton: 2.07, ciclo: 0.18 },
                "PT-F":  { privado: 2.3, publico: 0.42, peaton: 2.13, ciclo: 0.03 }
            },
            "Mediano": { // Tabla de ENTRADA para Otro Equipamiento - Mediano 
                "PM-L":  { privado: 0.45, publico: 0.07, peaton: 0.10, ciclo: 0.03 },
                "PMd-L": { privado: 1.8, publico: 0.28, peaton: 0.20, ciclo: 0.13 },
                "PT-L":  { privado: 3.0, publico: 0.7, peaton: 0.29, ciclo: 0.11 },
                "PMd-F": { privado: 3.0, publico: 0.46, peaton: 0.12, ciclo: 0.21 },
                "PT-F":  { privado: 2.8, publico: 0.51, peaton: 0.18, ciclo: 0.04 }
            },
            "Menor": { // Tabla de ENTRADA para Otro Equipamiento - Menor 
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PMd-L": { privado: 1.8, publico: 0.28, peaton: 0.20, ciclo: 0.13 },
                "PT-L":  { privado: 3.0, publico: 0.7, peaton: 0.29, ciclo: 0.11 },
                "PMd-F": { privado: 3.0, publico: 0.46, peaton: 0.12, ciclo: 0.21 },
                "PT-F":  { privado: 2.8, publico: 0.51, peaton: 0.18, ciclo: 0.04 }
            },
            "Básico": { // Tabla de ENTRADA para Otro Equipamiento - Básico 
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PMd-L": { privado: 1.8, publico: 0.28, peaton: 0.20, ciclo: 0.13 },
                "PT-L":  { privado: 3.0, publico: 0.7, peaton: 0.29, ciclo: 0.11 },
                "PMd-F": { privado: 3.0, publico: 0.46, peaton: 0.12, ciclo: 0.21 },
                "PT-F":  { privado: 2.8, publico: 0.51, peaton: 0.18, ciclo: 0.04 }
            }
        },
        tables_salida: {
            "Mayor": { // Tabla de ENTRADA para Otro Equipamiento - Mayor 
                "PM-L":  { privado: 0.38, publico: 0.06, peaton: 0.31, ciclo: 0.03 },
                "PMd-L": { privado: 1.5, publico: 0.23, peaton: 1.24, ciclo: 0.11 },
                "PT-L":  { privado: 2.5, publico: 0.59, peaton: 2.26, ciclo: 0.09 },
                "PMd-F": { privado: 2.5, publico: 0.38, peaton: 2.07, ciclo: 0.18 },
                "PT-F":  { privado: 2.3, publico: 0.42, peaton: 2.13, ciclo: 0.03 }
            },
            "Mediano": { // Tabla de ENTRADA para Otro Equipamiento - Mediano 
                "PM-L":  { privado: 0.45, publico: 0.07, peaton: 0.10, ciclo: 0.03 },
                "PMd-L": { privado: 1.8, publico: 0.28, peaton: 0.20, ciclo: 0.13 },
                "PT-L":  { privado: 3.0, publico: 0.7, peaton: 0.29, ciclo: 0.11 },
                "PMd-F": { privado: 3.0, publico: 0.46, peaton: 0.12, ciclo: 0.21 },
                "PT-F":  { privado: 2.8, publico: 0.51, peaton: 0.18, ciclo: 0.04 }
            },
            "Menor": { // Tabla de ENTRADA para Otro Equipamiento - Menor 
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PMd-L": { privado: 1.8, publico: 0.28, peaton: 0.20, ciclo: 0.13 },
                "PT-L":  { privado: 3.0, publico: 0.7, peaton: 0.29, ciclo: 0.11 },
                "PMd-F": { privado: 3.0, publico: 0.46, peaton: 0.12, ciclo: 0.21 },
                "PT-F":  { privado: 2.8, publico: 0.51, peaton: 0.18, ciclo: 0.04 }
            },
            "Básico": { // Tabla de ENTRADA para Otro Equipamiento - Básico 
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PMd-L": { privado: 1.8, publico: 0.28, peaton: 0.20, ciclo: 0.13 },
                "PT-L":  { privado: 3.0, publico: 0.7, peaton: 0.29, ciclo: 0.11 },
                "PMd-F": { privado: 3.0, publico: 0.46, peaton: 0.12, ciclo: 0.21 },
                "PT-F":  { privado: 2.8, publico: 0.51, peaton: 0.18, ciclo: 0.04 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            const _escalaId = generateInputId("Escala de Proyecto");
            const escala = inputs[_escalaId];
            if (!escala || escala === "Seleccionar") return { error: "Por favor, seleccione una escala." };
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada[escala];
            const _tablaS = this.tables_salida[escala];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, escala, superficieRaw: superficie * 100});
        }
    }, 
    // NUEVA ENTRADA: Establecimiento dedicado a actividades religiosas
    "Establecimiento dedicado a actividades religiosas": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { // Valores de la tabla de ENTRADA (según imagen)
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00  },
                "PMd-L": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00  },
                "PT-L":  { privado: 0.13, publico: 0.34, peaton: 0.4, ciclo: 0.04 },
                "PMd-F": { privado: 0.26, publico: 0.68, peaton: 0.80, ciclo: 0.08 },
                "PT-F":  { privado: 0.2, publico: 0.51, peaton: 0.6, ciclo: 0.06 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00  },
                "PMd-L": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00  },
                "PT-L":  { privado: 0.13, publico: 0.34, peaton: 0.4, ciclo: 0.04 },
                "PMd-F": { privado: 0.26, publico: 0.68, peaton: 0.80, ciclo: 0.08 },
                "PT-F":  { privado: 0.2, publico: 0.51, peaton: 0.6, ciclo: 0.06 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    }, 

    // NUEVA ENTRADA: Centro Cultural, Museo, Biblioteca, Galería de Arte o Centro de Conveciones
    "Centro Cultural, Museo, Biblioteca, Galería de Arte o Centro de Conveciones": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { // Valores de la tabla de ENTRADA (según imagen)
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PMd-L": { privado: 0.18, publico: 0.45, peaton: 0.53, ciclo: 0.05 },
                "PT-L":  { privado: 0.26, publico: 0.68, peaton: 0.80, ciclo: 0.08 },
                "PMd-F": { privado: 0.35, publico: 0.9, peaton: 1.06, ciclo: 0.11 },
                "PT-F":  { privado: 0.18, publico: 0.45, peaton: 0.53, ciclo: 0.05  }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PMd-L": { privado: 0.18, publico: 0.45, peaton: 0.53, ciclo: 0.05 },
                "PT-L":  { privado: 0.26, publico: 0.68, peaton: 0.80, ciclo: 0.08 },
                "PMd-F": { privado: 0.35, publico: 0.9, peaton: 1.06, ciclo: 0.11 },
                "PT-F":  { privado: 0.18, publico: 0.45, peaton: 0.53, ciclo: 0.05  }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    }, 
    // NUEVA ENTRADA: Sala de concierto o espectáculos, Cine, Teatro, Auditorio
    "Sala de concierto o espectáculos, Cine, Teatro, Auditorio": {
        fields: ["Número de asientos"], // Utiliza 'Número de asientos'
        tables_entrada: {
            "default": { // Valores de la tabla de ENTRADA (según imagen)
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00  },
                "PMd-L": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00  },
                "PT-L":  { privado: 0.01, publico: 0.03, peaton: 0.03, ciclo: 0.01 },
                "PMd-F": { privado: 0.01, publico: 0.01, peaton: 0.02, ciclo: 0.01 },
                "PT-F":  { privado: 0.01, publico: 0.02, peaton: 0.02, ciclo: 0.01 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00  },
                "PMd-L": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00  },
                "PT-L":  { privado: 0.01, publico: 0.03, peaton: 0.03, ciclo: 0.01 },
                "PMd-F": { privado: 0.01, publico: 0.01, peaton: 0.02, ciclo: 0.01 },
                "PT-F":  { privado: 0.01, publico: 0.02, peaton: 0.02, ciclo: 0.01 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Número de asientos");
            let numAsientos = parseFloat(inputs[_inputId]);
            if (isNaN(numAsientos) || numAsientos <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, numAsientos, {numAsientos});
        }
    }, 

    // NUEVA ENTRADA: Otro Equipamiento de Clase Culto y Cultura
    "Otro Equipamiento de Clase Culto y Cultura": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { // Valores de la tabla de ENTRADA (según imagen)
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PMd-L": { privado: 0.18, publico: 0.45, peaton: 0.53, ciclo: 0.05 },
                "PT-L":  { privado: 0.35, publico: 0.9, peaton: 1.06, ciclo: 0.11 },
                "PMd-F": { privado: 0.26, publico: 0.68, peaton: 0.80, ciclo: 0.08 },
                "PT-F":  { privado: 0.18, publico: 0.45, peaton: 0.53, ciclo: 0.05  }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PMd-L": { privado: 0.18, publico: 0.45, peaton: 0.53, ciclo: 0.05 },
                "PT-L":  { privado: 0.35, publico: 0.9, peaton: 1.06, ciclo: 0.11 },
                "PMd-F": { privado: 0.26, publico: 0.68, peaton: 0.80, ciclo: 0.08 },
                "PT-F":  { privado: 0.18, publico: 0.45, peaton: 0.53, ciclo: 0.05  }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    }, 
    // NUEVA ENTRADA: Centro Club Deportivo
    "Centro Club Deportivo": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { // Valores de la tabla de ENTRADA 
                "PM-L":  { privado: 0.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 }, 
                "PMd-L": { privado: 0.1, publico: 0.24, peaton: 0.28, ciclo: 0.03 },
                "PT-L":  { privado: 0.19, publico: 0.48, peaton: 0.56, ciclo: 0.06 },
                "PMd-F": { privado: 0.14, publico: 0.36, peaton: 0.42, ciclo: 0.04 },
                "PT-F":  { privado: 0.1, publico: 0.24, peaton: 0.28, ciclo: 0.03 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 }, 
                "PMd-L": { privado: 0.1, publico: 0.24, peaton: 0.28, ciclo: 0.03 },
                "PT-L":  { privado: 0.19, publico: 0.48, peaton: 0.56, ciclo: 0.06 },
                "PMd-F": { privado: 0.14, publico: 0.36, peaton: 0.42, ciclo: 0.04 },
                "PT-F":  { privado: 0.1, publico: 0.24, peaton: 0.28, ciclo: 0.03 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
    // NUEVA ENTRADA: Gimnasio
    "Gimnasio": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { // Valores de la tabla de ENTRADA (CORREGIDOS según imagen)
                "PM-L":  { privado: 0.05, publico: 0.13, peaton: 0.15, ciclo: 0.02 },
                "PMd-L": { privado: 0.05, publico: 0.13, peaton: 0.15, ciclo: 0.02 },
                "PT-L":  { privado: 0.1, publico: 0.26, peaton: 0.31, ciclo: 0.03 },
                "PMd-F": { privado: 0.08, publico: 0.20, peaton: 0.23, ciclo: 0.02 },
                "PT-F":  { privado: 0.05, publico: 0.13, peaton: 0.15, ciclo: 0.02 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.05, publico: 0.13, peaton: 0.15, ciclo: 0.02 },
                "PMd-L": { privado: 0.05, publico: 0.13, peaton: 0.15, ciclo: 0.02 },
                "PT-L":  { privado: 0.1, publico: 0.26, peaton: 0.31, ciclo: 0.03 },
                "PMd-F": { privado: 0.08, publico: 0.20, peaton: 0.23, ciclo: 0.02 },
                "PT-F":  { privado: 0.05, publico: 0.13, peaton: 0.15, ciclo: 0.02 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
    // NUEVA ENTRADA: Multicancha
    "Multicancha": {
        fields: ["Superficie terreno (m²)"],
        tables_entrada: {
            "default": { // Valores de la tabla de ENTRADA (CORREGIDOS según imagen)
                "PM-L":  { privado: 0.03, publico: 0.07, peaton: 0.08, ciclo: 0.01 },
                "PMd-L": { privado: 0.03, publico: 0.07, peaton: 0.08, ciclo: 0.01 },
                "PT-L":  { privado: 0.05, publico: 0.14, peaton: 0.16, ciclo: 0.02 },
                "PMd-F": { privado: 0.04, publico: 0.1, peaton: 0.12, ciclo: 0.01 },
                "PT-F":  { privado: 0.03, publico: 0.07, peaton: 0.08, ciclo: 0.01 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.03, publico: 0.07, peaton: 0.08, ciclo: 0.01 },
                "PMd-L": { privado: 0.03, publico: 0.07, peaton: 0.08, ciclo: 0.01 },
                "PT-L":  { privado: 0.05, publico: 0.14, peaton: 0.16, ciclo: 0.02 },
                "PMd-F": { privado: 0.04, publico: 0.1, peaton: 0.12, ciclo: 0.01 },
                "PT-F":  { privado: 0.03, publico: 0.07, peaton: 0.08, ciclo: 0.01 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie terreno (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
    // NUEVA ENTRADA: Otro Equipamiento Deportivo
    "Otro Equipamiento Deportivo": {
        fields: ["Superficie terreno (m²)"],
        tables_entrada: {
            "default": { // Valores de la tabla de ENTRADA (CORREGIDOS según imagen)
                "PM-L":  { privado: 0.03, publico: 0.07, peaton: 0.08, ciclo: 0.01 },
                "PMd-L": { privado: 0.03, publico: 0.07, peaton: 0.08, ciclo: 0.01 },
                "PT-L":  { privado: 0.05, publico: 0.14, peaton: 0.16, ciclo: 0.02 },
                "PMd-F": { privado: 0.04, publico: 0.10, peaton: 0.12, ciclo: 0.01 },
                "PT-F":  { privado: 0.03, publico: 0.07, peaton: 0.08, ciclo: 0.01 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.03, publico: 0.07, peaton: 0.08, ciclo: 0.01 },
                "PMd-L": { privado: 0.03, publico: 0.07, peaton: 0.08, ciclo: 0.01 },
                "PT-L":  { privado: 0.05, publico: 0.14, peaton: 0.16, ciclo: 0.02 },
                "PMd-F": { privado: 0.04, publico: 0.10, peaton: 0.12, ciclo: 0.01 },
                "PT-F":  { privado: 0.03, publico: 0.07, peaton: 0.08, ciclo: 0.01 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie terreno (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
    // NUEVA ENTRADA: Estadio
    "Estadio": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { // Valores de la tabla de ENTRADA (CORREGIDOS según imagen)
                "PM-L":  { privado: 0.00, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PMd-L": { privado: 0.00, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-L":  { privado: 4.12, publico: 8.24, peaton: 8.24, ciclo: 0.82 },
                "PMd-F": { privado: 4.12, publico: 8.24, peaton: 8.24, ciclo: 0.82 },
                "PT-F":  { privado: 4.12, publico: 8.24, peaton: 8.24, ciclo: 0.82 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.00, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PMd-L": { privado: 0.00, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-L":  { privado: 4.12, publico: 8.24, peaton: 8.24, ciclo: 0.82 },
                "PMd-F": { privado: 4.12, publico: 8.24, peaton: 8.24, ciclo: 0.82 },
                "PT-F":  { privado: 4.12, publico: 8.24, peaton: 8.24, ciclo: 0.82 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
        // NUEVA ENTRADA: Establecimientos Educacionales
    "Establecimientos Educacionales": {
        fields: ["Número de estudiantes", "Nivel educativo"],
        tables_entrada: {
            "Educación Parvularia y Prebásica": { // Tabla de ENTRADA (según imagen)
                "PM-L":  { privado: 0.338, publico: 0.073, peaton: 0.525, ciclo: 0.023 },
                "PMd-L": { privado: 0.0, publico: 0.00, peaton: 0.0, ciclo: 0.0 },
                "PT-L":  { privado: 0.126, publico: 0.06, peaton: 0.264, ciclo: 0.025 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            },
            "Educación Básica, Media, Especial o Técnico Profesional": { 
                "PM-L":  { privado: 0.67, publico: 0.2, peaton: 0.38, ciclo: 0.02 },
                "PMd-L": { privado: 0.2, publico: 0.06, peaton: 0.12, ciclo: 0.02 },
                "PT-L":  { privado: 0.08, publico: 0.02, peaton: 0.05, ciclo: 0.01 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            },
            "Educación Superior (Universidades, IP, CFT)": { 
                "PM-L":  { privado: 0.14, publico: 0.21, peaton: 0.06, ciclo: 0.05 },
                "PMd-L": { privado: 0.02, publico: 0.05, peaton: 0.02, ciclo: 0.01 },
                "PT-L":  { privado: 0.05, publico: 0.13, peaton: 0.04, ciclo: 0.03 },
                "PMd-F": { privado: 0.03, publico: 0.08, peaton: 0.02, ciclo: 0.02 },
                "PT-F":  { privado: 0.03, publico: 0.08, peaton: 0.02, ciclo: 0.02 }
            },
            "Otro Equipamiento Educacional": {
                "PM-L":  { privado: 0.02, publico: 0.04, peaton: 0.01, ciclo: 0.01 },
                "PMd-L": { privado: 0.02, publico: 0.05, peaton: 0.02, ciclo: 0.01 },
                "PT-L":  { privado: 0.01, publico: 0.04, peaton: 0.01, ciclo: 0.01 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        tables_salida: {
            "Educación Parvularia y Prebásica": {
                "PM-L":  { privado: 0.212, publico: 0.032, peaton: 0.222, ciclo: 0.01 },
                "PMd-L": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-L":  { privado: 0.143, publico: 0.061, peaton: 0.343, ciclo: 0.024 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            },
            "Educación Básica, Media, Especial o Técnico Profesional": {
                "PM-L":  { privado: 0.2, publico: 0.06, peaton: 0.11, ciclo: 0.01 },
                "PMd-L": { privado: 0.29, publico: 0.09, peaton: 0.16, ciclo: 0.02 },
                "PT-L":  { privado: 0.48, publico: 0.15, peaton: 0.26, ciclo: 0.03 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            },
            "Educación Superior (Universidades, IP, CFT)": {
                "PM-L":  { privado: 0.01, publico: 0.02, peaton: 0.01, ciclo: 0.00 },
                "PMd-L": { privado: 0.02, publico: 0.03, peaton: 0.01, ciclo: 0.01 },
                "PT-L":  { privado: 0.04, publico: 0.09, peaton: 0.03, ciclo: 0.02 },
                "PMd-F": { privado: 0.03, publico: 0.08, peaton: 0.02, ciclo: 0.02 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            },
            "Otro Equipamiento Educacional": {
                "PM-L":  { privado: 0.02, publico: 0.04, peaton: 0.01, ciclo: 0.01 },
                "PMd-L": { privado: 0.02, publico: 0.05, peaton: 0.02, ciclo: 0.01 },
                "PT-L":  { privado: 0.01, publico: 0.04, peaton: 0.01, ciclo: 0.01 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Número de estudiantes");
            let numEstudiantes = parseFloat(inputs[_inputId]);
            const _nivelId = generateInputId("Nivel educativo");
            const nivelEducativo = inputs[_nivelId];
            if (!nivelEducativo || nivelEducativo === "Seleccionar") return { error: "Por favor, seleccione un nivel educativo." };
            if (isNaN(numEstudiantes) || numEstudiantes <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            const _tablaE = this.tables_entrada[nivelEducativo];
            const _tablaS = this.tables_salida[nivelEducativo];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, numEstudiantes, {nivelEducativo, numEstudiantes});
        }
    },
    // NUEVA ENTRADA: Parque de entretenciones, Locales de juegos, Zoológicos
    "Parque de entretenciones, Locales de juegos, Zoológicos": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { 
                "PM-L":  { privado: 0.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PMd-L": { privado: 0.1, publico: 0.25, peaton: 0.29, ciclo: 0.03 },
                "PT-L":  { privado: 0.02, publico: 0.06, peaton: 0.07, ciclo: 0.001 },
                "PMd-F": { privado: 0.15, publico: 0.5, peaton: 0.58, ciclo: 0.06 },
                "PT-F":  { privado: 0.04, publico: 0.09, peaton: 0.11, ciclo: 0.01 }
            }
        },
        tables_salida: {
            "default": {
                "PM-L":  { privado: 0.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PMd-L": { privado: 0.02, publico: 0.06, peaton: 0.07, ciclo: 0.01 },
                "PT-L":  { privado: 0.1, publico: 0.25, peaton: 0.29, ciclo: 0.03 },
                "PMd-F": { privado: 0.09, publico: 0.12, peaton: 0.15, ciclo: 0.02 },
                "PT-F":  { privado: 0.14, publico: 0.3, peaton: 0.44, ciclo: 0.04 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
    // NUEVA ENTRADA: Casino de Juegos
    "Casino de Juegos": {
        fields: ["Superficie de terreno (m²)"],
        tables_entrada: {
            "default": { 
                "PM-L":  { privado: 0.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PMd-L": { privado: 0.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PT-L":  { privado: 0.42, publico: 0.11, peaton: 0.11, ciclo: 0.03 },
                "PMd-F": { privado: 0.21, publico: 0.06, peaton: 0.06, ciclo: 0.01 },
                "PT-F":  { privado: 0.42, publico: 0.11, peaton: 0.11, ciclo: 0.03 }
            }
        },
        tables_salida: {
            "default": { 
                "PM-L":  { privado: 0.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PMd-L": { privado: 0.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PT-L":  { privado: 0.33, publico: 0.09, peaton: 0.09, ciclo: 0.02 },
                "PMd-F": { privado: 0.17, publico: 0.05, peaton: 0.05, ciclo: 0.01 },
                "PT-F":  { privado: 0.33, publico: 0.09, peaton: 0.09, ciclo: 0.02}
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie de terreno (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
    // NUEVA ENTRADA: Otro Equipamiento de Espacimiento
    "Otro Equipamiento de Espacimiento": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { 
                "PM-L":  { privado: 0.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PMd-L": { privado: 0.1, publico: 0.25, peaton: 0.29, ciclo: 0.03 },
                "PT-L":  { privado: 0.02, publico: 0.06, peaton: 0.07, ciclo: 0.01 },
                "PMd-F": { privado: 0.15, publico: 0.05, peaton: 0.58, ciclo: 0.06 },
                "PT-F":  { privado: 0.04, publico: 0.09, peaton: 0.11, ciclo: 0.01 }
            }
        },
        tables_salida: {
            "default": { 
                "PM-L":  { privado: 0.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PMd-L": { privado: 0.02, publico: 0.06, peaton: 0.07, ciclo: 0.01 },
                "PT-L":  { privado: 0.1, publico: 0.25, peaton: 0.29, ciclo: 0.03 },
                "PMd-F": { privado: 0.09, publico: 0.12, peaton: 0.15, ciclo: 0.02 },
                "PT-F":  { privado: 0.14, publico: 0.38, peaton: 0.44, ciclo: 0.04 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
    // NUEVA ENTRADA: Salud Primaria de Urgencias, CESFAM
    "Salud Primaria de Urgencias, CESFAM": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { // Valores de la tabla de ENTRADA (según imagen)
                "PM-L":  { privado: 1.57, publico: 1.15, peaton: 0.83, ciclo: 0.06 },
                "PMd-L": { privado: 0.68, publico: 0.63, peaton: 0.5, ciclo: 0.04 },
                "PT-L":  { privado: 0.68, publico: 0.63, peaton: 0.5, ciclo: 0.04  },
                "PMd-F": { privado: 0.34, publico: 0.32, peaton: 0.25, ciclo: 0.02 },
                "PT-F":  { privado: 0.34, publico: 0.32, peaton: 0.25, ciclo: 0.02  }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.59, publico: 1.0, peaton: 0.71, ciclo: 0.04 },
                "PMd-L": { privado: 1.10, publico: 0.6, peaton: 0.48, ciclo: 0.04 },
                "PT-L":  { privado: 1.1, publico: 0.6, peaton: 0.48, ciclo: 0.01 },
                "PMd-F": { privado: 0.55, publico: 0.3, peaton: 0.24, ciclo: 0.01 },
                "PT-F":  { privado: 0.55, publico: 0.3, peaton: 0.24, ciclo: 0.01  }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
    // NUEVA ENTRADA: Centro de Rehabilitación o atención Secundaria
    "Centro de Rehabilitación o atención Secundaria": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": {
                "PM-L":  { privado: 1.57, publico: 1.15, peaton: 0.83, ciclo: 0.06 },
                "PMd-L": { privado: 0.68, publico: 0.63, peaton: 0.5, ciclo: 0.04 },
                "PT-L":  { privado: 0.68, publico: 0.63, peaton: 0.5, ciclo: 0.04  },
                "PMd-F": { privado: 0.34, publico: 0.32, peaton: 0.25, ciclo: 0.02 },
                "PT-F":  { privado: 0.34, publico: 0.32, peaton: 0.25, ciclo: 0.02  }
            }
        },
        tables_salida: {
            "default": { 
                "PM-L":  { privado: 0.59, publico: 1.0, peaton: 0.71, ciclo: 0.04 },
                "PMd-L": { privado: 1.10, publico: 0.6, peaton: 0.48, ciclo: 0.04 },
                "PT-L":  { privado: 1.1, publico: 0.6, peaton: 0.48, ciclo: 0.01 },
                "PMd-F": { privado: 0.55, publico: 0.3, peaton: 0.24, ciclo: 0.01 },
                "PT-F":  { privado: 0.55, publico: 0.3, peaton: 0.24, ciclo: 0.01  }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },

    // NUEVA ENTRADA: Salud Hospitales-Clínicas
    "Salud Hospitales-Clínicas": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { 
                "PM-L":  { privado: 1.57, publico: 1.15, peaton: 0.83, ciclo: 0.06 },
                "PMd-L": { privado: 0.68, publico: 0.63, peaton: 0.5, ciclo: 0.04 },
                "PT-L":  { privado: 0.68, publico: 0.63, peaton: 0.5, ciclo: 0.04  },
                "PMd-F": { privado: 0.34, publico: 0.32, peaton: 0.25, ciclo: 0.02 },
                "PT-F":  { privado: 0.34, publico: 0.32, peaton: 0.25, ciclo: 0.02  }
            }
        },
        tables_salida: {
            "default": { 
                "PM-L":  { privado: 0.59, publico: 1.0, peaton: 0.71, ciclo: 0.04 },
                "PMd-L": { privado: 1.10, publico: 0.6, peaton: 0.48, ciclo: 0.04 },
                "PT-L":  { privado: 1.1, publico: 0.6, peaton: 0.48, ciclo: 0.01 },
                "PMd-F": { privado: 0.55, publico: 0.3, peaton: 0.24, ciclo: 0.01 },
                "PT-F":  { privado: 0.55, publico: 0.3, peaton: 0.24, ciclo: 0.01  }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
    // NUEVA ENTRADA: Crematorio
    "Crematorio": {
        fields: ["Superficie de terreno (m²)"],
        tables_entrada: {
            "default": { // Valores de la tabla de ENTRADA (usando la tabla de "Centro de Rehabilitación...")
                "PM-L":  { privado: 0.01, publico: 0.04, peaton: 0.04, ciclo: 0.01 },
                "PMd-L": { privado: 0.03, publico: 0.07, peaton: 0.08, ciclo: 0.01 },
                "PT-L":  { privado: 0.01, publico: 0.04, peaton: 0.04, ciclo: 0.01 },
                "PMd-F": { privado: 0.02, publico: 0.05, peaton: 0.06, ciclo: 0.01 },
                "PT-F":  { privado: 0.01, publico: 0.04, peaton: 0.04, ciclo: 0.01 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.01, publico: 0.04, peaton: 0.04, ciclo: 0.01 },
                "PMd-L": { privado: 0.03, publico: 0.07, peaton: 0.08, ciclo: 0.01 },
                "PT-L":  { privado: 0.01, publico: 0.04, peaton: 0.04, ciclo: 0.01 },
                "PMd-F": { privado: 0.02, publico: 0.05, peaton: 0.06, ciclo: 0.01 },
                "PT-F":  { privado: 0.01, publico: 0.04, peaton: 0.04, ciclo: 0.01 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie de terreno (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
    // NUEVA ENTRADA: Sede Junta de Vecinos, ClubSocial u Otro Equipamiento destinado a Actividades Comunitarias
    "Sede Junta de Vecinos, ClubSocial u Otro Equipamiento destinado a Actividades Comunitarias": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { // Valores de la tabla de ENTRADA (según imagen)
                "PM-L":  { privado: 0.02, publico: 0.04, peaton: 0.05, ciclo: 0.01 },
                "PMd-L": { privado: 0.02, publico: 0.05, peaton: 0.06, ciclo: 0.01 },
                "PT-L":  { privado: 0.03, publico: 0.06, peaton: 0.08, ciclo: 0.01 },
                "PMd-F": { privado: 0.02, publico: 0.04, peaton: 0.05, ciclo: 0.01 },
                "PT-F":  { privado: 0.02, publico: 0.04, peaton: 0.05, ciclo: 0.01 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.02, publico: 0.04, peaton: 0.05, ciclo: 0.01 },
                "PMd-L": { privado: 0.02, publico: 0.05, peaton: 0.06, ciclo: 0.01 },
                "PT-L":  { privado: 0.03, publico: 0.06, peaton: 0.08, ciclo: 0.01 },
                "PMd-F": { privado: 0.02, publico: 0.04, peaton: 0.05, ciclo: 0.01 },
                "PT-F":  { privado: 0.02, publico: 0.04, peaton: 0.05, ciclo: 0.01 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
        // NUEVA ENTRADA: Oficinas de Servicios Públicos o Privados
    "Oficinas de Servicios Públicos o Privados": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { // Valores de la tabla de ENTRADA (según imagen)
                "PM-L":  { privado: 1.11, publico: 0.75, peaton: 0.56, ciclo: 0.05 },
                "PMd-L": { privado: 0.29, publico: 0.22, peaton: 0.13, ciclo: 0.01 },
                "PT-L":  { privado: 0.22, publico: 0.18, peaton: 0.1, ciclo: 0.01 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.20, publico: 0.15, peaton: 0.18, ciclo: 0.02 },
                "PMd-L": { privado: 0.47, publico: 0.21, peaton: 0.24, ciclo: 0.02 },
                "PT-L":  { privado: 0.85, publico: 0.58, peaton: 0.43, ciclo: 0.04 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
    // NUEVA ENTRADA: Centros Medicos o Dentales
    "Centros Medicos o Dentales": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { // Valores de la tabla de ENTRADA (según imagen)
                "PM-L":  { privado: 1.57, publico: 1.15, peaton: 0.83, ciclo: 0.06 },
                "PMd-L": { privado: 0.68, publico: 0.63, peaton: 0.5, ciclo: 0.04 },
                "PT-L":  { privado: 0.68, publico: 0.63, peaton: 0.5, ciclo: 0.04 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.59, publico: 1.0, peaton: 0.71, ciclo: 0.04 },
                "PMd-L": { privado: 1.1, publico: 0.6, peaton: 0.48, ciclo: 0.01 },
                "PT-L":  { privado: 1.1, publico: 0.6, peaton: 0.48, ciclo: 0.01 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },

    // NUEVA ENTRADA: Servicios Artesanales o de Reparación
    "Servicios Artesanales o de Reparación": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { 
                "PM-L":  { privado: 0.08, publico: 0.15, peaton: 0.19, ciclo: 0.02 },
                "PMd-L": { privado: 0.4, publico: 0.08, peaton: 0.10, ciclo: 0.01 },
                "PT-L":  { privado: 0.06, publico: 0.11, peaton: 0.14, ciclo: 0.01 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.08, publico: 0.15, peaton: 0.19, ciclo: 0.02 },
                "PMd-L": { privado: 0.4, publico: 0.08, peaton: 0.10, ciclo: 0.01 },
                "PT-L":  { privado: 0.06, publico: 0.11, peaton: 0.14, ciclo: 0.01 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
    // NUEVA ENTRADA: Edificios o Plazas de Estacionamientos
    "Edificios o Plazas de Estacionamientos": {
        fields: ["Número de estacionamientos"],
        tables_entrada: {
            "default": { // Valores de la tabla de ENTRADA (según imagen)
                "PM-L":  { privado: 0.24, publico: 0.06, peaton: 0.08, ciclo: 0.00 },
                "PMd-L": { privado: 0.23, publico: 0.03, peaton: 0.09, ciclo: 0.00 },
                "PT-L":  { privado: 0.18, publico: 0.02, peaton: 0.07, ciclo: 0.00 },
                "PMd-F": { privado: 0.12, publico: 0.02, peaton: 0.05, ciclo: 0.00 },
                "PT-F":  { privado: 0.12, publico: 0.02, peaton: 0.05, ciclo: 0.00 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.23, publico: 0.06, peaton: 0.08, ciclo: 0.00 },
                "PMd-L": { privado: 0.22, publico: 0.03, peaton: 0.08, ciclo: 0.00 },
                "PT-L":  { privado: 0.23, publico: 0.06, peaton: 0.08, ciclo: 0.00 },
                "PMd-F": { privado: 0.11, publico: 0.02, peaton: 0.04, ciclo: 0.00 },
                "PT-F":  { privado: 0.11, publico: 0.02, peaton: 0.04, ciclo: 0.00 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Número de estacionamientos");
            let numEstacionamientos = parseFloat(inputs[_inputId]);
            if (isNaN(numEstacionamientos) || numEstacionamientos <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, numEstacionamientos, {numEstacionamientos});
        }
    },
    // NUEVA ENTRADA: Industrias
    "Industrias": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { 
                "PM-L":  { privado: 0.43, publico: 0.02, peaton: 0.02, ciclo: 0.02 },
                "PMd-L": { privado: 0.24, publico: 0.01, peaton: 0.01, ciclo: 0.01 },
                "PT-L":  { privado: 0.24, publico: 0.01, peaton: 0.01, ciclo: 0.01 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        tables_salida: {
            "default": { 
                "PM-L":  { privado: 0.26, publico: 0.01, peaton: 0.02, ciclo: 0.01 },
                "PMd-L": { privado: 0.26, publico: 0.01, peaton: 0.02, ciclo: 0.01  },
                "PT-L":  { privado: 0.39, publico: 0.01, peaton: 0.01, ciclo: 0.02 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },

    // NUEVA ENTRADA: Bodegas Industriales
    "Bodegas Industriales / Grandes Depósitos": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { 
                "PM-L":  { privado: 0.12, publico: 0.31, peaton: 0.36, ciclo: 0.01 },
                "PMd-L": { privado: 0.09, publico: 0.23, peaton: 0.27, ciclo: 0.01 },
                "PT-L":  { privado: 0.06, publico: 0.16, peaton: 0.18, ciclo: 0.01 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        tables_salida: {
            "default": { 
                "PM-L":  { privado: 0.06, publico: 0.16, peaton: 0.18, ciclo: 0.01 },
                "PMd-L": { privado: 0.09, publico: 0.23, peaton: 0.27, ciclo: 0.01 },
                "PT-L":  { privado: 0.12, publico: 0.31, peaton: 0.36, ciclo: 0.01 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },
    // NUEVA ENTRADA: Talleres
    "Talleres": {
        fields: ["Superficie edificada (m²)"],
        tables_entrada: {
            "default": { 
                "PM-L":  { privado: 0.08, publico: 0.15, peaton: 0.19, ciclo: 0.02 },
                "PMd-L": { privado: 0.40, publico: 0.08, peaton: 0.10, ciclo: 0.01 },
                "PT-L":  { privado: 0.06, publico: 0.11, peaton: 0.14, ciclo: 0.01 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        tables_salida: {
            "default": { 
                "PM-L":  { privado: 0.06, publico: 0.11, peaton: 0.14, ciclo: 0.01 },
                "PMd-L": { privado: 0.40, publico: 0.08, peaton: 0.10, ciclo: 0.01 },
                "PT-L":  { privado: 0.08, publico: 0.15, peaton: 0.19, ciclo: 0.02 },
                "PMd-F": { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie edificada (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    },

    // NUEVA ENTRADA: Plantas de Revisión Técnica
    "Plantas de Revisión Técnica": {
        fields: ["Número de Líneas de Revisión"],
        tables_entrada: {
            "default": { 
                "PM-L":  { privado: 7.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PMd-L": { privado: 5.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PT-L":  { privado: 7.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PMd-F": { privado: 5.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PT-F":  { privado: 0.0, publico: 0.0, peaton: 0.0, ciclo: 0.00  }
            }
        },
        tables_salida: {
            "default": { 
                "PM-L":  { privado: 7.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PMd-L": { privado: 5.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PT-L":  { privado: 7.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PMd-F": { privado: 5.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PT-F":  { privado: 1.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Número de Líneas de Revisión");
            let numLineas = parseFloat(inputs[_inputId]);
            if (isNaN(numLineas) || numLineas <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, numLineas, {numLineas});
        }
    },

    // NUEVA ENTRADA: Terminal de Servicios de Transporte Público
    "Terminal de Servicios de Transporte Público": {
        fields: ["Dársena"],
        tables_entrada: {
            "default": { 
                "PM-L":  { privado: 0.72, publico: 24.02, peaton: 0.77, ciclo: 0.01 },
                "PMd-L": { privado: 0.64, publico: 24.00, peaton: 0.75, ciclo: 0.01 },
                "PT-L":  { privado: 1.31, publico: 21.66, peaton: 1.34, ciclo: 0.01 },
                "PMd-F": { privado: 0.64, publico: 24.00, peaton: 0.75, ciclo: 0.01 },
                "PT-F":  { privado: 1.31, publico: 21.66, peaton: 1.34, ciclo: 0.01  }
            }
        },
        tables_salida: {
            "default": { 
                "PM-L":  { privado: 0.31, publico: 21.57, peaton: 0.80, ciclo: 0.01 },
                "PMd-L": { privado: 0.14, publico: 20.16, peaton: 0.76, ciclo: 0.01 },
                "PT-L":  { privado: 0.84, publico: 23.93, peaton: 1.34, ciclo: 0.01 },
                "PMd-F": { privado: 0.14, publico: 20.16, peaton: 0.76, ciclo: 0.01 },
                "PT-F":  { privado: 0.84, publico: 23.93, peaton: 1.34, ciclo: 0.01 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Dársena");
            let numDarsena = parseFloat(inputs[_inputId]);
            if (isNaN(numDarsena) || numDarsena <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, numDarsena, {numDarsena});
        }
    },
    // NUEVA ENTRADA: Relleno Sanitario Estación Exclusiva de Transferencia de Residuos
    "Relleno Sanitario Estación Exclusiva de Transferencia de Residuos": {
        fields: ["Superficie de terreno (m²)"],
        tables_entrada: {
            "default": { // Valores de la tabla de ENTRADA (usando la tabla de "Centro de Rehabilitación...")
                "PM-L":  { privado: 0.06, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PMd-L": { privado: 0.12, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PT-L":  { privado: 0.09, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PMd-F": { privado: 0.06, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PT-F":  { privado: 0.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 }
            }
        },
        tables_salida: {
            "default": { // Mismos valores de entrada para la salida
                "PM-L":  { privado: 0.06, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PMd-L": { privado: 0.12, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PT-L":  { privado: 0.09, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PMd-F": { privado: 0.06, publico: 0.00, peaton: 0.00, ciclo: 0.00 },
                "PT-F":  { privado: 0.00, publico: 0.00, peaton: 0.00, ciclo: 0.00 }
            }
        },
        calculate: function(inputs) {
            const _inputId = generateInputId("Superficie de terreno (m²)");
            let superficie = parseFloat(inputs[_inputId]);
            if (isNaN(superficie) || superficie <= 0) return { error: "Por favor, ingrese un valor válido y positivo." };
            superficie = superficie / 100;
            const _tablaE = this.tables_entrada["default"];
            const _tablaS = this.tables_salida["default"];
            if (!_tablaE || !_tablaS) return { error: "Tabla no encontrada para los parámetros indicados." };
            return calcularViajesGenerico(_tablaE, _tablaS, superficie, {superficie, superficieRaw: superficie * 100});
        }
    }


};

// 2. Mapeo de categorías y subcategorías (GLOBAL)
const subcategorias = {
    "residencial": ["Seleccionar","Casas", "Departamentos", "Hoteles", "Residencial de Sistema de Atención a la Niñez y Adolecencia", "Residencial Estudiantes", "Residencial Adultos Mayores"],
    "cientifico": ["Seleccionar","Centro de investigación, desarrollo o innovación científica"],
    "comercial": ["Seleccionar","Centro Comercial", "Locales Comerciales", "Supermercados", "Restaurant-Bar", "Estación de Servicio", "Centro Servicio Automotor", "Otro Equipamiento"],
    "cultural": ["Seleccionar","Establecimiento dedicado a actividades religiosas", "Centro Cultural, Museo, Biblioteca, Galería de Arte o Centro de Conveciones", "Sala de concierto o espectáculos, Cine, Teatro, Auditorio", "Otro Equipamiento de Clase Culto y Cultura"],
    "deporte": ["Seleccionar","Centro Club Deportivo", "Gimnasio", "Multicancha", "Otro Equipamiento Deportivo", "Estadio"],
    "educacion": ["Seleccionar","Establecimientos Educacionales"],
    "esparcimiento": ["Seleccionar","Parque de entretenciones, Locales de juegos, Zoológicos", "Casino de Juegos", "Otro Equipamiento de Espacimiento"],
    "salud": ["Seleccionar","Salud Primaria de Urgencias, CESFAM", "Centro de Rehabilitación o atención Secundaria", "Salud Hospitales-Clínicas", "Crematorio"],
    "social": ["Seleccionar", "Sede Junta de Vecinos, ClubSocial u Otro Equipamiento destinado a Actividades Comunitarias"],
    "industrial": ["Seleccionar","Industrias", "Bodegas Industriales / Grandes Depósitos", "Talleres", "Plantas de Revisión Técnica"],
    "servicios": ["Seleccionar","Oficinas de Servicios Públicos o Privados", "Centros Medicos o Dentales", "Servicios Artesanales o de Reparación", "Edificios o Plazas de Estacionamientos"],
    "infraestructura": ["Seleccionar","Terminal de Servicios de Transporte Público", "Relleno Sanitario Estación Exclusiva de Transferencia de Residuos"],
};

// Mapeo de tipos de campos que son select en lugar de input number (GLOBAL)
const camposTipo = {
    "Escala": ["Mayor", "Mediano"],
    "Escala del Proyecto": ["Mayor", "Mediano", "Menor-Básico"],
    "Escala de Proyecto": ["Mayor", "Mediano", "Menor", "Básico"],
    "Nivel educativo": ["Educación Parvularia y Prebásica", "Educación Básica, Media, Especial o Técnico Profesional", "Educación Superior (Universidades, IP, CFT)", "Otro Equipamiento Educacional"]
};

// === Función global para generar IDs de input consistentes ===
function generateInputId(campo) {
    if (typeof campo !== 'string' || !campo) return '';
    return campo
        .toLowerCase()
        .replace('(m²)', '_m2')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // quita tildes preservando la letra base
        .replace(/\s+/g, '_')
        .replace(/[^a-z0-9_]/g, '');
}

// Mapa inverso: inputId → etiqueta legible con tildes
const _ETIQUETAS_CAMPOS = {
    "superficie_util_construida_m2": "Superficie útil construida (m²)",
    "numero_de_casas":               "Número de casas",
    "numero_de_departamentos":       "Número de departamentos",
    "numero_de_habitaciones":        "Número de habitaciones",
    "numero_de_estudiantes":         "Número de estudiantes",
    "numero_de_asientos":            "Número de asientos",
    "numero_de_dispensadores":       "Número de dispensadores",
    "numero_de_lineas_de_revision":  "Número de Líneas de Revisión",
    "numero_de_estacionamientos":    "Número de estacionamientos",
    "darsena":                       "Dársena",
    "superficie_edificada_m2":       "Superficie edificada (m²)",
    "superficie_terreno_m2":         "Superficie terreno (m²)",
    "superficie_de_terreno_m2":      "Superficie de terreno (m²)",
    "superficie_de_terreno_m2":      "Superficie de terreno (m²)",
    "escala":                        "Escala",
    "escala_del_proyecto":           "Escala del Proyecto",
    "escala_de_proyecto":            "Escala de Proyecto",
    "nivel_educativo":               "Nivel educativo",
    "tipocrecimiento":               "Tipo de Crecimiento",
};

// === Funciones globales para determinar tipo de IMIV (también se mueven fuera de DOMContentLoaded) ===
function determinarTipoIMIVVehiculos(maxPrivadoTotal) {
    if (maxPrivadoTotal <= 20) return "No Requiere IMIV";
    if (maxPrivadoTotal > 20 && maxPrivadoTotal <= 80) return "IMIV Básico";
    if (maxPrivadoTotal > 80 && maxPrivadoTotal <= 250) return "IMIV Intermedio";
    if (maxPrivadoTotal > 250) return "IMIV Mayor";
    return "Desconocido";
}

function determinarTipoIMIVOtros(maxOtrosTotal) {
    if (maxOtrosTotal <= 40) return "No Requiere IMIV";
    if (maxOtrosTotal > 40 && maxOtrosTotal <= 160) return "IMIV Básico";
    if (maxOtrosTotal > 160 && maxOtrosTotal <= 500) return "IMIV Intermedio";
    if (maxOtrosTotal > 500) return "IMIV Mayor";
    return "Desconocido";
}

// === Funciones globales para determinar el Área de Influencia ===

// Para viajes de vehículos (Modo Privado)
function determinarAreaDeInfluenciaVehiculos(maxPrivadoTotal, tipoCrecimiento = null) {
    if (maxPrivadoTotal <= 20) {
        return "-";
    }
    if (maxPrivadoTotal > 20 && maxPrivadoTotal <= 80) {
        return "1 intersección";
    }
    if (maxPrivadoTotal > 80 && maxPrivadoTotal <= 120) {
        return "2 intersecciones";
    }
    if (maxPrivadoTotal > 120 && maxPrivadoTotal <= 180) {
        return "3 intersecciones";
    }
    if (maxPrivadoTotal > 180 && maxPrivadoTotal <= 250) {
        return "4 intersecciones";
    }
    if (maxPrivadoTotal > 250 && maxPrivadoTotal <= 400) {
        return "5 intersecciones";
    }
    if (maxPrivadoTotal > 400 && maxPrivadoTotal <= 550) {
    return "6 intersecciones";
    }
    if (maxPrivadoTotal > 550 && maxPrivadoTotal <= 750) {
    return "7 intersecciones";
    }
    if (maxPrivadoTotal > 750 && maxPrivadoTotal <= 1000) {
    return "8 intersecciones";
    }
    if (!tipoCrecimiento) return "Seleccione tipo de crecimiento";

    if (tipoCrecimiento === "densificacion") {
        if (maxPrivadoTotal <= 1250) return "9 intersecciones";
        if (maxPrivadoTotal <= 1550) return "10 intersecciones";
        if (maxPrivadoTotal <= 1900) return "11 intersecciones";
        return "12 intersecciones";
    }

    if (tipoCrecimiento === "extension") {
        if (maxPrivadoTotal <= 1200) return "9 intersecciones";
        if (maxPrivadoTotal <= 1400) return "10 intersecciones";
        if (maxPrivadoTotal <= 1600) return "11 intersecciones";
        if (maxPrivadoTotal <= 1800) return "12 intersecciones";
        return "13, más 1 adicional por cada 200 veh/h (máx. 20)";
    }

    return "-";
}

// Nueva función para viajes de Otros Modos
function determinarAreaDeInfluenciaOtros(maxOtrosTotal) {
    if (maxOtrosTotal <= 40) {
        return "-";
    }
    if (maxOtrosTotal > 40 && maxOtrosTotal <= 160) {
        return "1 intersección";
    }
    if (maxOtrosTotal > 160 && maxOtrosTotal <= 500) {
        return "3 intersecciones";
    }
        if (maxOtrosTotal > 500 && maxOtrosTotal <= 2000) {
        return "6 intersecciones";
    }
    if (maxOtrosTotal > 2000) {
        return "8";
    }
    return "-"; // Valor por defecto
}

// --- UMBRALES (Vehículos) ---
function _umbralesVehiculos(tipoCrecimiento) {
  // Tramos base (<=1000 independiente del tipo de crecimiento)
  const base = [
    {label: "-", max: 20},
    {label: "1 intersección", max: 80},
    {label: "2 intersecciones", max: 120},
    {label: "3 intersecciones", max: 180},
    {label: "4 intersecciones", max: 250},
    {label: "5 intersecciones", max: 400},
    {label: "6 intersecciones", max: 550},
    {label: "7 intersecciones", max: 750},
    {label: "8 intersecciones", max: 1000}
  ];

  if (!tipoCrecimiento) return base; // si falta, sólo sabemos hasta 1000

  // Tramos >1000 según crecimiento
  if (tipoCrecimiento === "densificacion") {
    return base.concat([
      {label: "9 intersecciones", max: 1250},
      {label: "10 intersecciones", max: 1550},
      {label: "11 intersecciones", max: 1900},
      {label: "12 intersecciones", max: Infinity}
    ]);
  }

  // extensión
  return base.concat([
    {label: "9 intersecciones", max: 1200},
    {label: "10 intersecciones", max: 1400},
    {label: "11 intersecciones", max: 1600},
    {label: "12 intersecciones", max: 1800},
    {label: "13+ (máx. 20)", max: Infinity} // tratamos 13+ como abierto
  ]);
}

// Devuelve el umbral (máximo) de la categoría anterior para VEHÍCULOS
function _umbralPrevioVehiculos(maxPrivadoTotal, tipoCrecimiento) {
  const tramos = _umbralesVehiculos(tipoCrecimiento);
  let idx = tramos.findIndex(t => maxPrivadoTotal <= t.max);
  if (idx <= 0) return null; // ya está en "-" o no aplica
  // categoría anterior:
  return tramos[idx - 1].max; // número (límite superior del tramo anterior)
}

// --- UMBRALES (Otros) ---
function _umbralesOtros() {
  // Usa tu definición vigente (ajústala si cambian reglas)
  return [
    {label: "-", max: 40},
    {label: "1 intersección", max: 160},
    {label: "3 intersecciones", max: 500},
    {label: "6 intersecciones", max: 2000},
    {label: "8 intersecciones", max: Infinity}
  ];
}

function _umbralPrevioOtros(maxOtrosTotal) {
  const tramos = _umbralesOtros();
  let idx = tramos.findIndex(t => maxOtrosTotal <= t.max);
  if (idx <= 0) return null;
  return tramos[idx - 1].max;
}


// === LÓGICA DE INTERACCIÓN CON EL DOM ===
// Todo el código que interactúa con el DOM se ejecuta después de que el DOM esté cargado.
document.addEventListener("DOMContentLoaded", function () {


    const tipoProyectoSelect = document.getElementById("tipo-proyecto");
    const subtipoSelect = document.getElementById("subtipo");
    const camposContainer = document.getElementById("campos");
    const resultadoDiv = document.getElementById("resultado");
    const botonCalcular = document.getElementById("calcular-btn");
    const botonAgregarCategoria = document.getElementById("agregar-categoria-btn");

    // Mostrar botón de agregar al seleccionar tipo
    if (tipoProyectoSelect) {
        tipoProyectoSelect.addEventListener("change", () => {
            actualizarSubcategorias();
            botonAgregarCategoria.style.display = "inline-block";
        });
    }

    if (subtipoSelect) {
        subtipoSelect.addEventListener("change", mostrarCampos);
    }

    if (botonAgregarCategoria) {
        botonAgregarCategoria.addEventListener("click", () => {
            const tipo = tipoProyectoSelect.value;
            const subtipo = subtipoSelect.value;
            const inputs = leerInputs();

            categoriasAgregadas.push({ tipo, subtipo, inputs });
            const totalPrivado = categoriasAgregadas
                .map(c => c.resultado?.maxPrivadoTotal || 0)
                .reduce((a, b) => a + b, 0);

            const mostrarTipoCrecimiento = totalPrivado > 1000;

            renderTablaCategoriasEditable(mostrarTipoCrecimiento);
            document.getElementById("mensaje-categoria").innerHTML = "Categoría agregada correctamente.";
        });
    }

    if (botonCalcular) {
        botonCalcular.addEventListener("click", () => {
            // 🛠️ 1. Sincronizar valores visibles en DOM con categoriasAgregadas
            document.querySelectorAll("#tabla-categorias input, #tabla-categorias select").forEach(element => {
                const index = element.dataset.index;
                const field = element.dataset.field;
                if (index !== undefined && field) {
                    categoriasAgregadas[index].inputs[field] = element.value;
                }
            });

            // 🧠 2. Realizar los cálculos por categoría
            const resultadosPorCategoria = categoriasAgregadas.map(cat => {
                const calculo = imivData[cat.subtipo].calculate(cat.inputs);
                if (calculo.error) {
                    alert(calculo.error);
                    return null;
                }

                // 🧠 3. Calcular áreas de influencia individuales
                calculo.areaDeInfluenciaVehiculos = determinarAreaDeInfluenciaVehiculos(
                    calculo.maxPrivadoTotal,
                    cat.inputs.tipoCrecimiento || null
                );
                calculo.areaDeInfluenciaOtros = determinarAreaDeInfluenciaOtros(calculo.maxOtrosTotal);

                return {
                    ...cat,
                    resultado: calculo
                };
            }).filter(r => r !== null);

            if (resultadosPorCategoria.length === 0) return;

            // 📊 4. Evaluar si debe mostrarse "tipo de crecimiento" en render
            const totalPrivado = resultadosPorCategoria.reduce((acc, item) => {
                return acc + (item.resultado?.maxPrivadoTotal || 0);
            }, 0);
            const mostrarTipoCrecimiento = totalPrivado > 1000;

            // ♻️ 5. Guardar resultados actualizados
            categoriasAgregadas = resultadosPorCategoria.map(r => ({
                tipo: r.tipo,
                subtipo: r.subtipo,
                inputs: r.inputs,
                resultado: r.resultado
            }));

            resultadosPorCategoria.forEach((item) => {
                item.resultado ||= {};
                const recInd = _recomendarIndividual(item) || {};
                item.resultado.recomendacionVehiculos = recInd.vehiculos || null;
                item.resultado.recomendacionOtros     = recInd.otros     || null;
            });

            // 🖼️ 6. Renderizar
            mostrarResultadosPorCategoria(resultadosPorCategoria);
            renderTablaCategoriasEditable(mostrarTipoCrecimiento);
            
            mostrarResumenTotal(resultadosPorCategoria);
           
        });
    }


    function limpiarNombreCampo(nombre) {
        // Usa el mapa centralizado con tildes correctas
        if (_ETIQUETAS_CAMPOS[nombre]) return _ETIQUETAS_CAMPOS[nombre];
        const key = nombre.toLowerCase();
        if (_ETIQUETAS_CAMPOS[key]) return _ETIQUETAS_CAMPOS[key];
        // fallback: guiones bajos a espacios
        return nombre.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase());
    }


    function renderTablaCategoriasEditable(mostrarTipoCrecimiento = false) {

        const tbody = document.querySelector("#tabla-categorias tbody");
        tbody.innerHTML = "";

        categoriasAgregadas.forEach((categoria, index) => {
            const row = document.createElement("tr");

            const cellId = document.createElement("td");
            cellId.textContent = index + 1;

            const cellTipo = document.createElement("td");
            cellTipo.textContent = categoria.tipo.charAt(0).toUpperCase() + categoria.tipo.slice(1).toLowerCase();

            const cellSubtipo = document.createElement("td");
            cellSubtipo.textContent = categoria.subtipo;

            const cellDetalles = document.createElement("td");
            const form = document.createElement("form");
            form.style.display = "flex";
            form.style.flexDirection = "column";
            form.style.gap = "8px";
            form.style.padding = "8px";
            form.style.border = "1px solid #ccc";
            form.style.borderRadius = "4px";

            Object.entries(categoria.inputs).forEach(([key, value]) => {
                if (key === "tipoCrecimiento") return; // ✅ Evitar duplicado 

                const label = document.createElement("label");
                label.style.display = "flex";
                label.style.justifyContent = "space-between";
                label.style.alignItems = "center";

                const span = document.createElement("span");
                span.textContent = limpiarNombreCampo(key);
                span.style.width = "130px";

                let input;

                if (key.toLowerCase().includes("escala")) {
                    input = document.createElement("select");
                    ["Mayor", "Mediano", "Menor-Básico"].forEach(opcion => {
                        const opt = document.createElement("option");
                        opt.value = opcion;
                        opt.textContent = opcion;
                        if (opcion === value) opt.selected = true;
                        input.appendChild(opt);
                    });
                } else if (key.toLowerCase().includes("nivel")) {
                    input = document.createElement("select");
                    const opcionesNivelEducativo = [
                        "Educación Parvularia y Prebásica",
                        "Educación Básica, Media, Especial o Técnico Profesional",
                        "Educación Superior (Universidades, IP, CFT)",
                        "Otro Equipamiento Educacional"
                    ];
                    opcionesNivelEducativo.forEach(opcion => {
                        const opt = document.createElement("option");
                        opt.value = opcion;
                        opt.textContent = opcion;
                        if (opcion === value) opt.selected = true;
                        input.appendChild(opt);
                    });
                } else {
                    input = document.createElement("input");
                    input.type = "number";
                    input.step = "any";
                    input.value = value;
                }

                input.dataset.index = index;
                input.dataset.field = key;
                input.style.width = "100px";
                input.style.marginLeft = "10px";

                label.appendChild(span);
                label.appendChild(input);
                form.appendChild(label);
            });

            // ✅ Añadir campo "Tipo de Crecimiento" si corresponde
            if (mostrarTipoCrecimiento || (categoria.resultado?.maxPrivadoTotal > 1000)) {
                const labelCrecimiento = document.createElement("label");
                labelCrecimiento.style.display = "flex";
                labelCrecimiento.style.justifyContent = "space-between";
                labelCrecimiento.style.alignItems = "center";

                const spanCrecimiento = document.createElement("span");
                spanCrecimiento.textContent = "Tipo de Crecimiento";
                spanCrecimiento.style.width = "130px";

                const selectCrecimiento = document.createElement("select");
                selectCrecimiento.dataset.index = index;
                selectCrecimiento.dataset.field = "tipoCrecimiento";
                selectCrecimiento.innerHTML = `
                    <option value="">Seleccionar</option>
                    <option value="densificacion">Densificación</option>
                    <option value="extension">Extensión</option>
                `;

                // ✅ Valor previamente guardado
                if (categoria.inputs.tipoCrecimiento) {
                    selectCrecimiento.value = categoria.inputs.tipoCrecimiento;
                }

                selectCrecimiento.style.width = "110px";
                selectCrecimiento.style.marginLeft = "10px";

                labelCrecimiento.appendChild(spanCrecimiento);
                labelCrecimiento.appendChild(selectCrecimiento);
                form.appendChild(labelCrecimiento);
            }



            cellDetalles.appendChild(form);

            const cellEliminar = document.createElement("td");
            const btnEliminar = document.createElement("button");
            btnEliminar.textContent = "🗑";
            btnEliminar.title = "Eliminar";
            btnEliminar.style.padding = "2px 6px";
            btnEliminar.style.fontSize = "12px";
            btnEliminar.onclick = (e) => {
                e.preventDefault();
                categoriasAgregadas.splice(index, 1);
                renderTablaCategoriasEditable();
            };
            cellEliminar.appendChild(btnEliminar);

            row.appendChild(cellId);
            row.appendChild(cellTipo);
            row.appendChild(cellSubtipo);
            row.appendChild(cellDetalles);
            row.appendChild(cellEliminar);

            tbody.appendChild(row);
        });

        // Actualiza inputs tipo number
        document.querySelectorAll("#tabla-categorias input").forEach(input => {
            input.addEventListener("input", (e) => {
                const index = e.target.dataset.index;
                const field = e.target.dataset.field;
                const value = parseFloat(e.target.value) || 0;
                categoriasAgregadas[index].inputs[field] = value;

            });
        });

        // 🔁 Actualiza selects (como tipo de crecimiento o escala)
        document.querySelectorAll("#tabla-categorias select").forEach(select => {
            select.addEventListener("change", (e) => {
                const index = e.target.dataset.index;
                const field = e.target.dataset.field;
                const value = e.target.value;
                categoriasAgregadas[index].inputs[field] = value;

            });
        });

    }

    // Función para actualizar las opciones de subcategoría
    function actualizarSubcategorias() {
        const tipo = tipoProyectoSelect.value;
        subtipoSelect.innerHTML = "<option value=''>Seleccione...</option>"; // Reset subtipo
        camposContainer.innerHTML = ""; // Limpiar campos dinámicos
        resultadoDiv.innerHTML = ""; // Limpiar resultados anteriores

        if (subcategorias[tipo]) {
            subcategorias[tipo].forEach(sub => {
                if (sub && sub !== "Seleccionar") {
                    const option = document.createElement("option");
                    option.value = sub;
                    option.textContent = sub;
                    subtipoSelect.appendChild(option);
                }
            });
        }
    }
    

    // Función para mostrar los campos de entrada según la subcategoría seleccionada
    function mostrarCampos() {
        const subtipo = subtipoSelect.value;
        camposContainer.innerHTML = ""; // Limpiar campos dinámicos
        resultadoDiv.innerHTML = ""; // Limpiar resultados anteriores

        // **VALIDACIÓN CRÍTICA**
        if (!subtipo || subtipo === "Seleccione...") {

            return;
        }

        const subcategoriaData = imivData[subtipo];
        
        if (!subcategoriaData || !subcategoriaData.fields) {
            camposContainer.innerHTML = "<p>No hay campos definidos para esta subcategoría o la subcategoría no es válida.</p>";

            return;
        }

        subcategoriaData.fields.forEach(campo => {
            const label = document.createElement("label");
            label.textContent = campo + ":";
            
            // Generación de ID de input consistente y robusta
            const inputId = generateInputId(campo); // <-- Aquí se llama a generateInputId (ahora global)
            label.setAttribute("for", inputId);

            let inputElement;

            // Aquí se determina si el campo es un select o un input numérico
            if (camposTipo[campo]) {
                inputElement = document.createElement("select");
                camposTipo[campo].forEach(optionText => {
                    const option = document.createElement("option");
                    option.value = optionText;
                    option.textContent = optionText;
                    inputElement.appendChild(option);
                });
            } else {
                inputElement = document.createElement("input");
                inputElement.type = "number";
                inputElement.min = "0";
                inputElement.step = "any";
            }
            
            inputElement.id = inputId;
            inputElement.name = inputId;

            camposContainer.appendChild(label);
            camposContainer.appendChild(inputElement);
        });
    }
    
});

document.getElementById("resetear-btn").addEventListener("click", () => {
    location.reload();
});
function leerInputs() {
    const inputs = document.querySelectorAll('#campos input, #campos select');
    const values = {};
    inputs.forEach(input => {
        values[input.name] = input.value;
    });
    return values;
}

function limpiarFormulario() {
    document.getElementById("campos").innerHTML = "";
    document.getElementById("tipo-proyecto").value = "";
    document.getElementById("subtipo").innerHTML = '<option value="">Seleccione...</option>';
    document.getElementById("agregar-categoria-btn").style.display = "none"; // Oculta el botón nuevamente

}

const _DRIVER_CANDIDATOS = [
  // Orden de prioridad: más específico primero
  // Claves que coinciden EXACTAMENTE con lo almacenado en resultado por calcularViajesGenerico
  {key: "superficieRaw",       etiqueta: "Superficie (m²)",                unidad: "m²",  esEntero: false},
  {key: "numHabitaciones",     etiqueta: "Número de habitaciones",         unidad: "",    esEntero: true},
  {key: "numEstudiantes",      etiqueta: "Número de estudiantes",          unidad: "",    esEntero: true},
  {key: "numAsientos",         etiqueta: "Número de asientos",             unidad: "",    esEntero: true},
  {key: "numDispensadores",    etiqueta: "Número de dispensadores",        unidad: "",    esEntero: true},
  {key: "numLineas",           etiqueta: "Número de líneas de revisión",   unidad: "",    esEntero: true},
  {key: "numDarsena",          etiqueta: "Dársena",                        unidad: "",    esEntero: true},
  {key: "numEstacionamientos", etiqueta: "Número de estacionamientos",     unidad: "",    esEntero: true},
  // Fallback: clave normalizada por si acaso
  {key: "superficie",          etiqueta: "Superficie (normalizada/100)",   unidad: "",    esEntero: false},
];
// === Helpers numéricos globales (única fuente ) ===
const round2 = (x) => Math.round(Number(x) * 100) / 100;
const ceil2  = (x) => Math.ceil(Number(x) * 100) / 100;
const _floor2 = (x) => Math.floor(Number(x) * 100) / 100;
const ModelCasas = {
  aporteHora: (SP, U, hora, modo) => computeAporteHoraHousing('Casas', SP, U, hora, modo),
  unitTrips:  (SP, hora, modo)    => computeAporteHoraHousing('Casas', SP, 1,  hora, modo)
};

const ModelDepartamentos = {
  aporteHora: (SP, U, hora, modo) => computeAporteHoraHousing('Departamentos', SP, U, hora, modo),
  unitTrips:  (SP, hora, modo)    => computeAporteHoraHousing('Departamentos', SP, 1,  hora, modo)
};

// === Helpers 2D para categorías con Superficie (S) y Unidades (U) ===
function getSU(item) {
  if (!item || !item.inputs) return null;

  // Intenta con los labels de “Casas”
  const sIdCasas = generateInputId?.("Superficie útil construida (m²)");
  const uIdCasas = generateInputId?.("Número de casas");

  // …y con los de “Departamentos”
  const sIdDepto = generateInputId?.("Superficie útil construida (m²)");
  const uIdDepto = generateInputId?.("Número de departamentos");

  // Prioriza según subtipo
  let S = NaN, U = NaN;
  if (/casa/i.test(item.subtipo)) {
    S = parseFloat(item.inputs[sIdCasas]);
    U = parseInt(item.inputs[uIdCasas], 10);
  } else if (/depto|depart/i.test(item.subtipo)) {
    S = parseFloat(item.inputs[sIdDepto]);
    U = parseInt(item.inputs[uIdDepto], 10);
  }

  if (!(S > 0) || !(U > 0)) return null;
  return { S, U }; // Superficie total y número de unidades
}

// === Paso 2: Wrapper de aporte por hora usando imivData (Casas / Departamentos) ===
// Requiere: imivData[subtipo] con {tables_entrada, tables_salida, getRange(...)}

const HORAS_IMIV = ["PM-L","PMd-L","PT-L","PMd-F","PT-F"]; // orden sólo por referencia

// 1) Aporte en la hora pico para Housings (Casas/Departamentos), dado SP (=S/U) y U
function computeAporteHoraHousing(subtipo, SP, U, hora, modo) {
  if (!imivData || !imivData[subtipo]) return null;
  const def = imivData[subtipo];
  const r   = def.getRange ? def.getRange(SP) : null;
  if (!r) return null;

  const te = def.tables_entrada?.[r];
  const ts = def.tables_salida?.[r];
  if (!te || !ts) return null;

  // --- ENTRADA (base PT-L) ---
  const baseE = te["PT-L"];
  if (!baseE) return null;
  const inducidoE_base =
    typeof baseE.inducido_formula === "function"
      ? baseE.inducido_formula(SP)
      : (Number(baseE.inducido_factor_base) || 1);

  const fe = te[hora];
  if (!fe) return null;
  const inducidoE =
    typeof fe.inducido_formula === "function"
      ? fe.inducido_formula(SP)
      : inducidoE_base * (Number(fe.inducido_factor_base) || 1);

  const privE = (Number(fe.privado_prop) || 0) * inducidoE * U;
  const pubE  = (Number(fe.publico_prop) || 0) * inducidoE * U;
  const peaE  = (Number(fe.peaton_prop)  || 0) * inducidoE * U;
  const cicE  = (Number(fe.ciclo_prop)   || 0) * inducidoE * U;

  // --- SALIDA (base PM-L) ---
  const baseS = ts["PM-L"];
  if (!baseS) return null;
  const inducidoS_base =
    typeof baseS.inducido_formula === "function"
      ? baseS.inducido_formula(SP)
      : (Number(baseS.inducido_factor_base) || 1);

  const fs = ts[hora];
  if (!fs) return null;
  const inducidoS =
    typeof fs.inducido_formula === "function"
      ? fs.inducido_formula(SP)
      : inducidoS_base * (Number(fs.inducido_factor_base) || 1);

  const privS = (Number(fs.privado_prop) || 0) * inducidoS * U;
  const pubS  = (Number(fs.publico_prop) || 0) * inducidoS * U;
  const peaS  = (Number(fs.peaton_prop)  || 0) * inducidoS * U;
  const cicS  = (Number(fs.ciclo_prop)   || 0) * inducidoS * U;

  // --- Selección de modo ---
  if (modo === "vehiculos" || modo === "Vehículos") {
    // Vehículos = componente privado (entrada + salida)
    return (privE + privS);
  } else {
    // Otros = público + peatón + ciclo (entrada + salida)
    return (pubE + peaE + cicE) + (pubS + peaS + cicS);
  }
}

// 2) Resolver SP' tal que aporteHora(SP', U, hora, modo) ≈ target
//    Búsqueda rango-por-rango para respetar los saltos de tabla (función no monotónica globalmente).
//    Retorna el SP' con MÍNIMO cambio respecto a SP0 que cumple el target.
function solveSPForTarget_Housing({ subtipo, U, hora, modo, target, SP0, dir }) {
  if (!(target > 0) || !(U > 0)) return NaN;

  // Rangos del modelo housing en orden creciente de SP
  const RANGOS_SP = [
    { lo: 1.0,   hi: 50.0  },
    { lo: 51.0,  hi: 60.0  },
    { lo: 61.0,  hi: 140.0 },
    { lo: 141.0, hi: 280.0 },
    { lo: 280.0, hi: 600.0 },
  ];

  const F = (SP) => computeAporteHoraHousing(subtipo, SP, U, hora, modo);

  // Bisección dentro de un rango (F monótona dentro de cada rango)
  function solveInRange(lo, hi) {
    let fLo = F(lo), fHi = F(hi);
    if (!Number.isFinite(fLo) || !Number.isFinite(fHi)) return null;
    // Asegurar orden ascendente
    if (fLo > fHi) { let tmp = lo; lo = hi; hi = tmp; tmp = fLo; fLo = fHi; fHi = tmp; }
    if (target < fLo - 0.05 || target > fHi + 0.05) return null;
    if (target <= fLo) return lo;
    if (target >= fHi) return hi;
    for (let it = 0; it < 80; it++) {
      const mid = (lo + hi) / 2;
      const fm  = F(mid);
      if (Math.abs(fm - target) < 1e-4) return mid;
      if (fm < target) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  // Índice del rango actual según SP0
  const SP0safe = (Number.isFinite(SP0) && SP0 > 0) ? SP0 : 80;
  let curIdx = RANGOS_SP.findIndex(r => SP0safe <= r.hi);
  if (curIdx < 0) curIdx = RANGOS_SP.length - 1;

  if (dir === "subir") {
    // Buscar desde rango actual hacia arriba; retornar el mínimo SP que alcanza target
    for (let i = curIdx; i < RANGOS_SP.length; i++) {
      const r = RANGOS_SP[i];
      const sp = solveInRange(r.lo, r.hi);
      if (sp !== null && Number.isFinite(sp)) {
        return Math.round(Math.max(r.lo, Math.min(r.hi, sp)) * 100) / 100;
      }
    }
  } else {
    // "bajar": buscar desde rango actual hacia abajo; retornar el MAYOR SP que da F(SP) <= target
    // (mayor SP = menor cambio para el usuario)
    for (let i = curIdx; i >= 0; i--) {
      const r = RANGOS_SP[i];
      const fMax = F(r.hi);
      const fMin = F(r.lo);
      // Si todo el rango ya está por debajo del target → la solución es el tope del rango
      if (fMax <= target) {
        return Math.round(r.hi * 100) / 100;
      }
      // Si hay cruce dentro del rango → resolver aquí
      if (fMin <= target) {
        const sp = solveInRange(r.lo, r.hi);
        if (sp !== null && Number.isFinite(sp)) {
          return Math.round(Math.min(r.hi, Math.max(r.lo, sp)) * 100) / 100;
        }
      }
      // Si fMin > target: rango entero sobre el target → bajar al rango inferior
    }
  }
  return NaN;
}

// Resolver U' (entero) tal que aporteHora(S/U', U', hora, modo) ≈ target, con S fija.
// Necesario porque SP = S/U cambia con U → cruza rangos de tabla (no lineal).
// dir = "bajar" → mayor U con viajes <= target (mínimo cambio, siempre que U' < U_actual)
// dir = "subir" → menor U con viajes >= target (mínimo cambio, siempre que U' > U_actual)
function solveUForTarget_Housing({ subtipo, S, hora, modo, target, U0, dir }) {
  if (!(S > 0) || !(target > 0)) return null;

  const F = (U) => computeAporteHoraHousing(subtipo, S / U, U, hora, modo);

  // Rango de búsqueda: de 1 a 3*U0 (amplio para cubrir no-monotonicidades)
  const Umax = Math.max(U0 * 3, 200);
  const Umin = 1;

  // Escanear todo el rango y recolectar candidatos
  // El "mejor" es el que minimiza |U' - U0| entre los que cumplen el criterio
  let bestU = null;
  let bestDist = Infinity;

  for (let U = Umin; U <= Umax; U++) {
    const v = F(U);
    if (!Number.isFinite(v)) continue;
    const cumple = (dir === "subir") ? (v >= target) : (v <= target);
    if (!cumple) continue;
    const dist = Math.abs(U - U0);
    if (dist < bestDist) {
      bestDist = dist;
      bestU = U;
    }
  }
  return bestU; // null si no encontrado
}

// Alternativas 2D coherentes con el mismo target (U fija, S fija, mixta)
function buildAlternativas2D_fromTarget_Housing(arg0, arg1, arg2, arg3, arg4, arg5) {
  const _round2 = (typeof round2 === "function")
    ? round2
    : (x => Math.round(Number(x) * 100) / 100);

  const MIN_S  = 1;  // m² mínimo (evita 0 / 0.01)
  const MIN_SP = 1;  // m² por unidad mínimo

  // Normaliza argumentos
  let S, U, subtipo, hora, modo, target, dir;
  if (typeof arg0 === "object" && arg0 && "S" in arg0) {
    ({ S, U, subtipo, hora, modo, target, dir } = arg0);
  } else {
    S       = arg0;
    U       = arg1;
    hora    = arg2;
    modo    = arg3;
    target  = arg4;
    subtipo = arg5 || "Casas"; // si no viene, por compatibilidad
  }

  if (!(S > 0) || !(U > 0) || !(target > 0) || !subtipo || !hora || !modo) return null;

  const SP = S / U;

   // (a) U fija → resolver SP' y S'
  let Sa = null;
  let SPfixU = solveSPForTarget_Housing({
    subtipo, U, hora, modo, target, SP0: SP, dir
  });
  if (Number.isFinite(SPfixU)) {
    SPfixU = Math.max(MIN_SP, SPfixU);
    const sCalc = _round2(SPfixU * U);
    Sa = Math.max(MIN_S, sCalc);
  }

  // (b) S fija → U' usando solver discreto (SP=S/U cambia con U → no lineal)
  let Ub = null;
  const unitRate = computeAporteHoraHousing(subtipo, SP, 1, hora, modo); // solo para mixta
  {
    const Ub_solve = solveUForTarget_Housing({ subtipo, S, hora, modo, target, U0: U, dir });
    if (Ub_solve !== null) Ub = Ub_solve;
  }

  // (c) Mixta (raíz): U' ≈ U * sqrt(k) y SP' tal que unidad' ≈ unidad * sqrt(k)
  let Uc = null, Sc = null;
  const aporte0 = computeAporteHoraHousing(subtipo, SP, U, hora, modo);
  if (Number.isFinite(aporte0) && aporte0 > 0 && Number.isFinite(unitRate) && unitRate > 0) {
    const k = target / aporte0;

    // U' por raíz (redondeo al entero más cercano ≥ 1)
    Uc = Math.max(1, Math.round(U * Math.sqrt(k)));

    // unitRate objetivo para 1 unidad
    const unitTarget = unitRate * Math.sqrt(k);
    let SPc = solveSPForTarget_Housing({
      subtipo, U: 1, hora, modo, target: unitTarget, SP0: SP, dir
    });
    if (Number.isFinite(SPc)) {
      SPc = Math.max(MIN_SP, SPc);
      const sCalc = _round2(SPc * Uc);
      Sc = Math.max(MIN_S, sCalc);
    }
  }

  return {
    a_Ufija_S: Sa,   // U fija → S’
    b_Sfija_U: Ub,   // S fija → U’
    c_mixta_S: Sc,   // Mixta → S’
    c_mixta_U: Uc    // Mixta → U’
  };
}







// Devuelve el primer driver disponible en r (o en inputs si no está en r)
function _pickDriver(item) {
  const r = item.resultado || {};
  for (const d of _DRIVER_CANDIDATOS) {
    const val = Number(r[d.key]);
    if (!Number.isNaN(val) && val > 0) return { ...d, valor: val, fuente: "resultado" };
  }
  // fallback a inputs
  const inp = item.inputs || {};
  for (const d of _DRIVER_CANDIDATOS) {
    const raw = inp[d.key] ?? inp[generateInputId?.(d.key)] ?? inp[("input_" + d.key)];
    const val = Number(raw);
    if (!Number.isNaN(val) && val > 0) return { ...d, valor: val, fuente: "inputs" };
  }
  return null;
}
// Detecta si el driver debe ser entero (unidades, asientos, estudiantes, deptos)
function _esDriverEntero(driver) {
  // Usa el campo esEntero del candidato si está definido
  if (typeof driver.esEntero === "boolean") return driver.esEntero;
  // Fallback por si el driver vino de otra fuente
  if (driver.key === "superficieRaw" || driver.key === "superficie") return false;
  return true; // todos los numéricos de conteo son enteros
}

function _sumarPorHora(lista, modo) {
  // modo: "vehiculos" usa 'privado'; "otros" usa (publico+peaton+ciclo)
  const horas = (lista[0]?.resultado?.tablaTotal || []).map(x => x.hora);
  const porHora = horas.map(h => ({hora: h, total: 0, aportes: []}));

  for (let i=0; i<horas.length; i++) {
    for (let k=0; k<lista.length; k++) {
      const fila = lista[k].resultado.tablaTotal[i];
      const contrib = (modo === "vehiculos")
        ? (fila.privado || 0)
        : ((fila.publico || 0) + (fila.peaton || 0) + (fila.ciclo || 0));
      porHora[i].total += contrib;
      porHora[i].aportes.push({idx: k, valor: contrib});
    }
  }
  return porHora;
}

function renderSelectorOptimizables(lista, modo, idControles, idResultado) {
  const cont = document.getElementById(idControles);
  const box  = document.getElementById(idResultado);
  if (!cont || !box || !Array.isArray(lista)) return;

  // UI de selección (igual a tu versión; deja marcado todo por defecto)
  cont.innerHTML = `
    <div style="display:flex; gap:.4rem; flex-wrap:wrap; align-items:center; font-size:.88em;">
      ${lista.map((it,i)=>`
        <label style="display:inline-flex; align-items:center; gap:.2rem; background:#fff; border:1px solid #ccc; border-radius:4px; padding:2px 7px; cursor:pointer;">
          <input type="checkbox" class="sel-cat" data-idx="${i}" checked style="cursor:pointer;">
          ${i+1}. ${it.subtipo || ('Cat. ' + (i+1))}
        </label>
      `).join("")}
      <button type="button" class="btn-reco" style="padding:3px 10px; font-size:.88em; background:#2c6fad; color:#fff; border:none; border-radius:4px; cursor:pointer;">↻ Recalcular</button>
    </div>
  `;

  // Helper: índices seleccionados
  const getSeleccion = () =>
    Array.from(cont.querySelectorAll('.sel-cat:checked')).map(el => +el.dataset.idx);

  // Recalcular y pintar usando SOLO el bloque unificado
  function recalcularYRender() {
    const indices = getSeleccion();

    // ← si no hay selección, NO llames al combinado y muestra el mensaje esperado
    if (!indices.length) {
        box.innerHTML = `<p><em>Seleccione al menos una categoría para calcular la recomendación.</em></p>`;
        return;
    }

    const rec = _recomendarCombinadoMulti(lista, modo, indices) || null;

    if (rec) rec.esIndividual = (indices.length === 1);

    box.innerHTML = bloqueRecomendacionMulti(rec, modo);
  }


  // Eventos
  cont.querySelector('.btn-reco').addEventListener('click', recalcularYRender);

  recalcularYRender();
}

function _deltaParaSubirVehiculos(actual, tipoCrec) {
  const base = Number(actual) || 0;
  const area0 = determinarAreaDeInfluenciaVehiculos(base, tipoCrec);
  if (!area0 || (typeof area0 === "string" && area0.startsWith("⚠"))) return null;

  const getArea = (x) => determinarAreaDeInfluenciaVehiculos(x, tipoCrec);

  // 1) Expansión hacia arriba hasta encontrar un punto en área superior
  let lo = base;
  let hi = lo;
  let step = Math.max(1, Math.ceil((lo || 1) * 0.1));
  for (let k = 0; k < 32 && getArea(hi) === area0; k++) {
    hi += step;
    step *= 2;
  }
  if (getArea(hi) === area0) return null; // no hay área superior

  // 2) Búsqueda binaria en continuo
  const EPS = 1e-6;
  let iter = 0;
  while ((hi - lo) > EPS && iter++ < 64) {
    const mid = (lo + hi) / 2;
    if (getArea(mid) === area0) lo = mid; else hi = mid;
  }

  // 3) “Snap” al mínimo valor con 2 decimales que está en el área nueva
  let objetivo = ceil2(hi); // subir hacia arriba en centésimas
  // si aun así cae en el área antigua por tolerancias, empujar un poco
  for (let k = 0; k < 8 && getArea(objetivo) === area0; k++) {
    objetivo = round2(objetivo + 0.01);
  }
  // minimizar: bajar de a 0.01 mientras siga en el área nueva
  for (let k = 0; k < 8; k++) {
    const cand = round2(objetivo - 0.01);
    if (cand <= lo) break;
    if (getArea(cand) === area0) break; // volvió al área vieja
    objetivo = cand; // aún válido en el área nueva → tomamos el mínimo posible
  }

  let delta = round2(objetivo - base);
  if (delta > 0 && delta < 0.01) delta = 0.01; // evita “0.00” por redondeos

  const areaSiguiente = determinarAreaDeInfluenciaVehiculos(objetivo + EPS, tipoCrec);
  return { objetivo, delta, areaActual: area0, areaSiguiente };
}

function _deltaParaSubirOtros(actual) {
  const base = Number(actual) || 0;
  const area0 = determinarAreaDeInfluenciaOtros(base);
  if (!area0 || (typeof area0 === "string" && area0.startsWith("⚠"))) return null;

  const getArea = (x) => determinarAreaDeInfluenciaOtros(x);

  // 1) Expansión hacia arriba
  let lo = base;
  let hi = lo;
  let step = Math.max(1, Math.ceil((lo || 1) * 0.1));
  for (let k = 0; k < 32 && getArea(hi) === area0; k++) {
    hi += step;
    step *= 2;
  }
  if (getArea(hi) === area0) return null;

  // 2) Búsqueda binaria
  const EPS = 1e-6;
  let iter = 0;
  while ((hi - lo) > EPS && iter++ < 64) {
    const mid = (lo + hi) / 2;
    if (getArea(mid) === area0) lo = mid; else hi = mid;
  }

  // 3) “Snap” estable a 2 decimales
  let objetivo = ceil2(hi);
  for (let k = 0; k < 8 && getArea(objetivo) === area0; k++) {
    objetivo = round2(objetivo + 0.01);
  }
  for (let k = 0; k < 8; k++) {
    const cand = round2(objetivo - 0.01);
    if (cand <= lo) break;
    if (getArea(cand) === area0) break;
    objetivo = cand;
  }

  let delta = round2(objetivo - base);
  if (delta > 0 && delta < 0.01) delta = 0.01;

  const areaSiguiente = determinarAreaDeInfluenciaOtros(objetivo + EPS);
  return { objetivo, delta, areaActual: area0, areaSiguiente };
}

function _composeMsgSubir(modo, a2, a3, a4, a5) {
  // --- FIRMA NUEVA: (modo, etiqueta, valorDriverObjetivo, unidad?) ---
  if (typeof a2 === "string" && typeof a3 === "number") {
    const etiqueta = a2;
    const unidad   = (typeof a4 === "string") ? a4 : "";
    const valTxt   = ceil2(a3); // subir => “techo” en 2 decimales
    return [
      `Para subir a la siguiente área de influencia en ${modo},`,
      "ajusta su",
      etiqueta,
      "a",
      `${valTxt}${unidad ? ` ${unidad}` : ""}.`
    ].join(" ");
  }

  // --- FIRMA LEGADA: (modo, objetivoPeak, delta, extra?) ---
  const objetivoPeak = Number(a2);
  const extra = (a4 && typeof a4 === "object") ? a4 : ((a5 && typeof a5 === "object") ? a5 : null);

  const etiqueta   = extra?.etiqueta || extra?.driver || "parámetro";
  const unidad     = extra?.unidad || "";
  const esEntero   = !!extra?.esEntero;
  const drvActual  = Number(extra?.driverValorActual);
  const peakActual = Number(extra?.peakActual);
  const aporteLid  = Number(extra?.aporteLider);

  // Permite que pasen el valor objetivo del driver ya calculado.
  let valObjetivo = extra?.valorObjetivo;

  // Si no viene, lo deducimos:
  if (!Number.isFinite(valObjetivo)) {
    if (Number.isFinite(drvActual)) {
      if (Number.isFinite(aporteLid) && Number.isFinite(peakActual)) {
        // Combinado: subir SOLO la líder hasta alcanzar objetivoPeak
        const necesita = objetivoPeak - (peakActual - aporteLid);
        if (necesita > aporteLid) {
          const factor = necesita / aporteLid;
          valObjetivo = drvActual * factor;
        }
      }
      if (!Number.isFinite(valObjetivo) && Number.isFinite(peakActual) && peakActual > 0) {
        // Individual: escala directa al nuevo peak
        const factor = objetivoPeak / peakActual;
        valObjetivo = drvActual * factor;
      }
    }
  }
  if (!Number.isFinite(valObjetivo)) valObjetivo = objetivoPeak;

  // Ajustes según tipo de driver
  if (esEntero) {
    valObjetivo = Math.max(Math.ceil(valObjetivo), (Number.isFinite(drvActual) ? drvActual + 1 : 1));
  } else {
    valObjetivo = ceil2(valObjetivo); // no quedar corto
    if (Number.isFinite(drvActual) && valObjetivo <= drvActual) {
      valObjetivo = ceil2(drvActual + 0.01);
    }
  }

  const valTxt = round2(valObjetivo);
  return [
    `Para subir a la siguiente área de influencia en ${modo},`,
    "ajusta su",
    String(etiqueta),
    "a",
    `${valTxt}${unidad ? ` ${unidad}` : ""}.`
  ].join(" ");
}

function _composeMsgBajar(modo, etiqueta, valor, unidad, extra = null) {
  const unidadTxt = unidad ? ` ${unidad}` : "";
  // ✅ Redondeo simple a 2 decimales una sola vez
  const valTxt = (typeof valor === "number")
    ? (Math.round(valor * 100) / 100).toString()
    : String(valor);

  // ✅ COMBINADO: usa valTxt (no 'valor') y cuida los espacios con join
  if (extra && extra.horaPeak && (extra.peakTotal !== undefined) && extra.subtipo) {
    const peakTxt = (typeof extra.peakTotal === "number")
      ? Math.round(extra.peakTotal).toString()
      : String(extra.peakTotal);

    return [
      `En ${modo},`,
      `el peak combinado ocurre a las ${extra.horaPeak} con ${peakTxt}.`,
      `La mayor contribución es de la categoría ${extra.subtipo}.`,
      "Para bajar el área de influencia,",
      "ajusta su",
      etiqueta,
      "a",
      `${valTxt}${unidadTxt}.`   // ← aquí va valTxt ya redondeado
    ].join(" ");
  }

  // ✅ INDIVIDUAL: también usa valTxt
  return [
    "Para bajar el área de influencia en",
    modo + ",",
    "ajusta",
    etiqueta,
    "a",
    `${valTxt}${unidadTxt}.`     // ← aquí también valTxt
  ].join(" ");
}

// Render de la recomendación multi (tabla de cambios + resumen)
function bloqueRecomendacionMulti(rec, modo) {
  if (!rec) return "";

  const titulo   = (modo === "vehiculos" || modo === "Vehículos") ? "Vehículos" : "Otros Modos";
  const peakTxt  = Math.round(rec.combinadoDesde || 0);
  const horaTxt  = rec.horaPeak || "";
  const areaActual = rec.areaActual || "—";

  // ── Helper: lista de cambios ────────────────────────────────────────────
  const mkList = (arr) => {
    if (!arr || !arr.length) return "";
    const items = arr.map(c => {
      const u    = c.unidad ? ` ${c.unidad}` : "";
      const act  = c.esEntero ? c.valorActual   : Math.round(c.valorActual   * 100) / 100;
      const sug  = c.esEntero ? c.valorSugerido : Math.round(c.valorSugerido * 100) / 100;
      let li = `<li><b>${c.subtipo}</b> — ${c.driver}: `
             + `<span style="text-decoration:line-through;opacity:.6">${act}${u}</span> → `
             + `<b style="color:#1a6e2e">${sug}${u}</b>`;
      if (c.notaRango) li += `<div style="margin:3px 0 3px 2px; font-size:.87em; color:#8a6500; background:#fffbe6; border-left:3px solid #f0c040; padding:3px 8px; border-radius:0 4px 4px 0;">⚠ ${c.notaRango}</div>`;
      if (c.alternativas2D) li += fmtAlt2D(c.alternativas2D);
      li += `</li>`;
      return li;
    }).join("");
    return `<ul style="margin:4px 0 0 0; padding-left:18px; line-height:1.7">${items}</ul>`;
  };

  // ── Card container ───────────────────────────────────────────────────────
  let html = `<div style="border:1px solid #d0d7de; border-radius:8px; overflow:hidden; font-size:.93em; margin-top:6px;">`;

  // ── Header: peak + área actual ───────────────────────────────────────────
  html += `<div style="background:#f6f8fa; padding:8px 12px; border-bottom:1px solid #d0d7de; display:flex; gap:16px; flex-wrap:wrap; align-items:center;">`;
  html += `<span>⏱ Peak <b>${titulo}</b>: <b>${peakTxt} viajes</b> a las ${horaTxt}</span>`;
  html += `<span>📍 Área actual: <b>${areaActual}</b></span>`;
  html += `</div>`;

  // ── Sección BAJAR ────────────────────────────────────────────────────────
  html += `<div style="padding:8px 12px; border-bottom:1px solid #eaecef;">`;
  if (Array.isArray(rec.cambios) && rec.cambios.length) {
    // Hay algo que ajustar para bajar
    const limTxt = Number.isFinite(rec.thresholdBajar) ? ` (≤ ${Math.round(rec.thresholdBajar)} viajes)` : "";
    html += `<div style="font-weight:600; margin-bottom:4px;">⬇ Para bajar área de influencia${limTxt}:</div>`;
    html += mkList(rec.cambios);
  } else if (rec.thresholdBajar === null || rec.thresholdBajar === undefined) {
    // Ya en el área mínima
    html += `<div style="color:#666;">✅ Ya en el <b>área mínima</b>. No se requiere reducir.</div>`;
  } else {
    // thresholdBajar existe pero no se pudo calcular cambio (ej: todas las categorías son fijas)
    html += `<div style="color:#666;">ℹ El ajuste para bajar no es posible con las categorías seleccionadas.</div>`;
  }
  html += `</div>`;

  // ── Sección SUBIR ────────────────────────────────────────────────────────
  html += `<div style="padding:8px 12px;">`;
  if (Array.isArray(rec.cambiosUp) && rec.cambiosUp.length) {
    const limUpTxt = Number.isFinite(rec.thresholdSubir) ? ` (> ${Math.round(rec.thresholdSubir)} viajes)` : "";
    const areaSig  = rec.areaSiguiente ? ` → ${rec.areaSiguiente}` : "";
    html += `<div style="font-weight:600; margin-bottom:4px;">⬆ Para subir área de influencia${limUpTxt}${areaSig}:</div>`;
    html += mkList(rec.cambiosUp);
  } else if (!rec.areaSiguiente || rec.thresholdSubir === null) {
    html += `<div style="color:#666;">✅ Ya en el <b>área máxima</b> posible.</div>`;
  } else {
    html += `<div style="color:#666;">ℹ No se pudo calcular el ajuste para subir.</div>`;
  }
  html += `</div>`;

  html += `</div>`; // end card
  return html;
}


// --- formateador de alternativas 2D (Casas/Departamentos) ---
function fmtAlt2D(alts) {
  if (!alts) return "";
  const s = x => Number(x).toFixed(2).replace(/\.00$/,'');
  const rows = [];
  if (Number.isFinite(alts.a_Ufija_S))
    rows.push(`<tr><td style="padding:2px 8px 2px 0; color:#555;">📐 Número de unidades fijo</td><td><b>S = ${s(alts.a_Ufija_S)} m²</b></td></tr>`);
  if (Number.isFinite(alts.b_Sfija_U))
    rows.push(`<tr><td style="padding:2px 8px 2px 0; color:#555;">📏 Superficie total fija</td><td><b>Unidades = ${alts.b_Sfija_U}</b></td></tr>`);
  if (Number.isFinite(alts.c_mixta_S) && Number.isFinite(alts.c_mixta_U))
    rows.push(`<tr><td style="padding:2px 8px 2px 0; color:#555;">⚖️ Reducción mixta</td><td><b>S = ${s(alts.c_mixta_S)} m²</b> y <b>Unidades = ${alts.c_mixta_U}</b></td></tr>`);
  if (!rows.length) return "";
  return `<table style="margin:6px 0 0 14px; font-size:.88em; border-collapse:collapse;">${rows.join("")}</table>`;
}




// Recomendación MULTI-categoría: reparte reducción entre índices seleccionados
function _recomendarCombinadoMulti(lista, modo, indicesSeleccionadas) {
    // 0) Selección por defecto
    if (!Array.isArray(indicesSeleccionadas) || !indicesSeleccionadas.length) {
        indicesSeleccionadas = lista.map((_, i) => i);
    }

    
        // Redondeos 2 dec con sesgo prudente (si ya tienes ceil2/round2 globales, se usan)
    const _ceil2  = (typeof ceil2  === "function") ? ceil2  : (x => Math.ceil(Number(x)*100)/100);


    // 1) Peak combinado y aportes
    const serie = _sumarPorHora(lista, modo);
    if (!serie || !serie.length) return null;

    let max = -Infinity, peak = null;
    for (const p of serie) {
        const tot = Number(p.total) || 0;
        if (tot > max) { max = tot; peak = p; }
    }
    if (!peak || !Array.isArray(peak.aportes)) return null;

    // 2) Umbral previo (vehículos puede requerir tipoCrec único si max>1000)
    let prev;
    let tipoCrec = null;
    if (modo === "vehiculos") {
        let conflicto = false;
        if (max > 1000) {
        for (const cat of lista) {
            const t = cat.inputs?.tipoCrecimiento || cat.inputs?.tipoCrec; // por si viene con otro nombre
            if (!t) { conflicto = true; break; }
            if (!tipoCrec) tipoCrec = t;
            else if (tipoCrec !== t) { conflicto = true; break; }
        }
        if (conflicto) {
            return { mensaje: "⚠ Inconsistencia en 'Tipo de Crecimiento' para el combinado de Vehículos." };
        }
        }
        prev = _umbralPrevioVehiculos(max, tipoCrec);
    } else {
        prev = _umbralPrevioOtros(max);
    }

    // 3) Aportes de categorías seleccionadas
    const setSel = new Set(indicesSeleccionadas);
    let sumaSel = 0;
    const aportesSel = [];
    for (const a of peak.aportes) {
        if (setSel.has(a.idx)) {
        const v = Number(a.valor) || 0;
        sumaSel += v;
        aportesSel.push({ idx: a.idx, valor: v });
        }
    }
    if (!aportesSel.length || !isFinite(sumaSel) || sumaSel <= 0) {
        return { mensaje: "Selecciona al menos una categoría para calcular la recomendación." };
    }

    const otros = max - sumaSel;
    const nombreModo = (modo === "vehiculos") ? "Vehículos" : "Otros Modos";
    const peakTxt    = Math.round(max);
    const horaTxt    = peak.hora;
    const esIndividual = Array.isArray(indicesSeleccionadas) && indicesSeleccionadas.length === 1;
    const etiquetaPeak = esIndividual ? "peak" : "peak combinado";
    const sujetoSel = esIndividual ? "la categoría seleccionada" : "las categorías seleccionadas";


    // 4) Estado de BAJAR (sin cortar flujo de SUBIR)
    const hayQueBajar     = (prev !== null) && (max > prev);
    const imposibleBajar  = hayQueBajar && (otros > prev);

    // 5) Cálculo de BAJAR (si aplica y es posible con la selección)
    let cambios;      // array o undefined
    let f;            // factor de reducción (solo si hay cambios)
    if (hayQueBajar && !imposibleBajar) {
        f = (prev - otros) / sumaSel;
        if (f < 0) f = 0;
        if (f > 1) f = 1;

        cambios = [];

        // IMPORTANTE: aquí necesitamos idx y valor (no solo idx)
        for (const ap of aportesSel) {
            const { idx, valor } = ap;

            const item  = lista[idx];
            const driver = _pickDriver(item);
            if (!driver || driver.valor == null) continue;

            const esEntero = _esDriverEntero(driver);
            let   nuevo    = driver.valor * f;
        

            if (esEntero) {
            // ENTERO: entero hacia abajo + asegurar reducción real
            nuevo = Math.floor(nuevo);
            if (nuevo < 1) nuevo = 1;
            if (nuevo >= driver.valor) {
                nuevo = Math.max(1, Math.floor(driver.valor) - 1);
            }
            } else {
            // CONTINUO: cortafuegos para no colapsar a 0.00 y evitar rebotes
            const EPS = 1e-6;
            const MIN_CONT = 0.01;

            nuevo = Math.floor((nuevo - EPS) * 100) / 100; // piso estable a 2 decimales
            if (nuevo < MIN_CONT) nuevo = MIN_CONT;

            if (!(nuevo < driver.valor)) {
                // fuerza paso mínimo de 0.01 hacia abajo
                nuevo = Math.floor((driver.valor - 0.01 - EPS) * 100) / 100;
                if (nuevo < MIN_CONT) nuevo = MIN_CONT;
            }
            if (nuevo < 0) nuevo = MIN_CONT;
            }

            // Registro base del cambio (por defecto, driver “normal”)
            const cambio = {
            idx,
            subtipo: item.subtipo,
            driver:  driver.etiqueta,
            unidad:  driver.unidad,
            esEntero: !!esEntero,
            valorActual: driver.valor,
            valorSugerido: nuevo
            };

            // Si es Casas/Departamentos, sustituye por solución coherente con S/U
            const su = getSU(item); // {S,U} o null
            if (su) {
            // aporte objetivo de la categoría con factor f (en la hora pico)
                const horaPico   = peak.hora;
                const aporteObj  = valor * f;            // ← usar 'valor' del ap
                const SP0        = su.S / su.U;
                const SPprime = solveSPForTarget_Housing({
                    subtipo: item.subtipo,
                    U: su.U,
                    hora: horaPico,
                    modo,
                    target: aporteObj,
                    SP0: SP0,
                    dir: "bajar"                               // clave: búsqueda hacia abajo
                });

                if (Number.isFinite(SPprime)) {
                    // S' = SP' * U
                    const Sprime = round2(SPprime * su.U);
                    const SprimeSafe = (Sprime < su.S)
                        ? Sprime
                        : round2(Math.max(0.01, su.S - 0.01));

                    cambio.driver        = "Superficie útil construida (m²)";
                    cambio.unidad        = "m²";
                    cambio.esEntero      = false;
                    cambio.valorActual   = su.S;
                    cambio.valorSugerido = SprimeSafe;

                    // Advertir si cruza límite de tabla
                    const rangoActual = imivData[item.subtipo]?.getRange?.(SP0);
                    const rangoNuevo  = imivData[item.subtipo]?.getRange?.(SPprime);
                    if (rangoActual && rangoNuevo && rangoActual !== rangoNuevo) {
                        cambio.notaRango = `Al reducir la superficie, la superficie por unidad `
                            + `pasa de ${round2(su.S/su.U)} a ${round2(SprimeSafe/su.U)} m²/unidad, `
                            + `cambiando de la tabla "${rangoActual}" a "${rangoNuevo}". `
                            + `Este salto de tabla ya fue considerado en el cálculo.`;
                    }

                } else {
                    // Fallback: S fija → U' con solver discreto
                    const Uprime = solveUForTarget_Housing({
                        subtipo: item.subtipo, S: su.S,
                        hora: horaPico, modo, target: aporteObj,
                        U0: su.U, dir: "bajar"
                    });
                    if (Uprime !== null) {
                        cambio.driver        = "Número de unidades";
                        cambio.unidad        = "";
                        cambio.esEntero      = true;
                        cambio.valorActual   = su.U;
                        cambio.valorSugerido = Uprime;
                    }
                }

                // 3) Opciones 2D coherentes con el mismo target
                cambio.alternativas2D = buildAlternativas2D_fromTarget_Housing({
                    S: su.S,
                    U: su.U,
                    subtipo: item.subtipo,
                    hora: horaPico,
                    modo,
                    target: aporteObj,
                    dir: "bajar"
                });
            }

            cambios.push(cambio);
        }

        if (!cambios.length) cambios = undefined;
    }


    // 6) SUBIR (siempre): hallar próximo objetivo del peak y repartir entre seleccionadas
    let mensajeSubir = null;
    let mensajesSubirPorCategoria = [];
    let up = null;
    const cambiosUp = [];  

    try {
    up = (modo === "vehiculos")
        ? _deltaParaSubirVehiculos(max, tipoCrec)
        : _deltaParaSubirOtros(max);

    if (!up) {
        if (modo === "vehiculos") {
        const aviso = "Para estimar la subida en Vehículos, selecciona un 'Tipo de Crecimiento' válido si el peak cruza 1000.";
        mensajeSubir = aviso;
        mensajesSubirPorCategoria.push(aviso);
        }
    } else {
        // Distribución proporcional
        let factorUpDistrib = 1;
        if (sumaSel > 0 && isFinite(up.delta)) {
        factorUpDistrib = 1 + (up.delta / sumaSel);
        if (!isFinite(factorUpDistrib) || factorUpDistrib <= 1) {
            factorUpDistrib = 1.0001; // evita no-op / inestabilidades
        }
        }

        for (const ap of aportesSel) {
        const { idx, valor } = ap;
        if (!(valor > 0)) continue;

        const it  = lista[idx];
        const drv = _pickDriver(it);
        if (!drv || !isFinite(Number(drv.valor))) continue;

        const su2 = getSU(it); // {S, U} para Casas/Deptos; null en otras

        if (su2) {
            // Objetivo de aporte para ESTA categoría
            const target = valor * factorUpDistrib;
            const SP0    = su2.S / su2.U;

            // U fija → resolver SP' y S' con solver
            let SPp = solveSPForTarget_Housing({
            subtipo: it.subtipo,
            U: su2.U,
            hora: peak.hora,
            modo,
            target,
            SP0,
            dir: "subir"
            });

            // Sugerencia principal en S (U fija)
            let SprimeUp;
            if (Number.isFinite(SPp)) {
            SprimeUp = Math.max(1, Math.round(SPp * su2.U * 100) / 100);
            } else {
            // Fallback estable
            SprimeUp = Math.max(1, Math.round(su2.S * factorUpDistrib * 100) / 100);
            }

            const upItem = {
            idx,
            subtipo: it.subtipo,
            driver: "Superficie útil construida (m²)",
            unidad: "m²",
            esEntero: false,
            valorActual: su2.S,
            valorSugerido: SprimeUp
            };

            // Alternativas 2D (U fija / S fija / Mixta), si procede
            const alt2d = buildAlternativas2D_fromTarget_Housing({
            S: su2.S,
            U: su2.U,
            subtipo: it.subtipo,
            hora: peak.hora,
            modo,
            target,
            dir: "subir"
            });
            if (alt2d) upItem.alternativas2D = alt2d;

            cambiosUp.push(upItem);
        } else {
            // Categorías no-housing: driver habitual
            const esEntero = _esDriverEntero(drv);
            let valUp = drv.valor * factorUpDistrib;
            valUp = esEntero
            ? Math.max(Math.ceil(valUp), drv.valor + 1)
            : ceil2(valUp);

            cambiosUp.push({
            idx,
            subtipo: it.subtipo,
            driver: drv.etiqueta,
            unidad: drv.unidad,
            esEntero,
            valorActual: drv.valor,
            valorSugerido: valUp
            });
        }
        }

        // Si solo hay 1 categoría seleccionada, puedes optar por el mensaje “general”
        if (mensajesSubirPorCategoria.length === 1 && aportesSel.length === 1) {
        mensajeSubir = mensajesSubirPorCategoria[0];
        mensajesSubirPorCategoria = [];
        } else {
        mensajeSubir = null;
        }
    }
    } catch (_) { /* noop */ }


    // 7) Números del encabezado
    const combinadoDesde    = Math.round(max);
    // ← 4) protege 'prev' por si es null
    const combinadoObjetivo = (prev != null ? Math.round(prev) : undefined);
    const combinadoNuevo    = (cambios && typeof f === "number")
        ? Math.round(otros + f * sumaSel)
        : Math.round(max);

    // 8) Mensaje final (sin cortar subidas)
    const fraseAplicar  = esIndividual ? "aplica la reducción indicada:" : "aplica la reducción indicada en cada una:";

    let mensaje = `En ${nombreModo}, el ${etiquetaPeak} ocurre a las ${horaTxt} con ${peakTxt}.`; 
    if (hayQueBajar) {
        if (imposibleBajar) {
            mensaje += ` Con ${sujetoSel}, no es posible bajar de categoría. Selecciona ${esIndividual ? "otra categoría" : "más categorías"} o ajusta el conjunto.`;
        } else {
            mensaje += ` Para bajar el área de influencia usando solo ${sujetoSel}, ${fraseAplicar}`;
        }
    } else {
    mensaje += ` No se requiere ajuste para bajar.`;
    }

    // 9) Compat: 'sugerencias' espejo de 'cambios' si existieran
    const sugerencias = (cambios || []).map(c => ({
        idx: c.idx,
        subtipo: c.subtipo,
        etiqueta: c.driver,
        unidad: c.unidad,
        actual: c.valorActual,
        sugerido: c.valorSugerido
    }));

    // Extra context: current area, adjacent areas and thresholds
    const _areaActual = (modo === "vehiculos")
        ? determinarAreaDeInfluenciaVehiculos(max, tipoCrec)
        : determinarAreaDeInfluenciaOtros(max);

    const _next = (modo === "vehiculos")
        ? _deltaParaSubirVehiculos(max, tipoCrec)
        : _deltaParaSubirOtros(max);

    return {
        mensaje,
        cambios,
        sugerencias,
        cambiosUp,               
        mensajeSubir,
        mensajesSubirPorCategoria,
        combinadoDesde,
        combinadoObjetivo,
        combinadoNuevo,
        esIndividual,
        horaPeak: horaTxt,
        areaActual: _areaActual,
        thresholdBajar: prev,          // viajes máx para entrar al área anterior (null si ya en mínima)
        thresholdSubir: _next ? _next.objetivo : null,   // viajes mín para entrar al área siguiente
        areaSiguiente: _next ? _next.areaSiguiente : null
    };
}
//Ordena los resultados de _recomendarCombinadoMulti para casos combinados
function _recomendarCombinado(lista, modo) {
  try {
    if (!Array.isArray(lista)) return null;
    // Selecciona todas las categorías
    const indices = lista.map((_, i) => i);
    // Delegar en el motor unificado
    const rec = _recomendarCombinadoMulti(lista, modo, indices);
    return rec || null;
  } catch (e) {
    // Evita romper flujos antiguos
    console && console.warn && console.warn("[dep]_recomendarCombinado delega en _recomendarCombinadoMulti:", e);
    return null;
  }
}
//Ordena los resultados de _recomendarCombinadoMulti para casos indivuales
function _recomendarIndividual(arg1, modo, idxOpt) {
  try {
    // Helper para normalizar el objeto de salida en INDIVIDUAL
    function normalizeIndividual(r, modoKey) {
      if (!r) return null;
      r.esIndividual = true;

      // 1) Si hay exactamente un cambio, sube datos al nivel raíz
      if (Array.isArray(r.cambios) && r.cambios.length === 1) {
        const c = r.cambios[0];
        r.valorActual   = c.valorActual;
        r.valorSugerido = c.valorSugerido;
        r.unidad        = c.unidad;
        r.driver        = c.driver;
        r.subtipo       = c.subtipo;

        // 2) Reconstruye el MENSAJE con _composeMsgBajar (ahora sí usa el wording correcto)
        const displayModo = (modoKey === "vehiculos") ? "Vehículos" : "Otros Modos";
        r.mensaje = _composeMsgBajar(
          displayModo,
          c.driver,
          c.valorSugerido,
          c.unidad
          // (sin 'extra' => usa la rama individual de tu _composeMsgBajar)
        );
      }

      // 3) Si vino exactamente UNA línea de "subir por categoría", colapsa en mensajeSubir
      if (Array.isArray(r.mensajesSubirPorCategoria) && r.mensajesSubirPorCategoria.length === 1) {
        r.mensajeSubir = r.mensajesSubirPorCategoria[0];
        r.mensajesSubirPorCategoria = [];
      }

      return r;
    }

    // LEGACY: _recomendarIndividual(item) -> devuelve { vehiculos, otros }
    if (!Array.isArray(arg1) && (modo === undefined || modo === null)) {
      const item = arg1;
      if (!item) return { vehiculos: null, otros: null };
      const lista = [item];

      const rVeh = _recomendarCombinadoMulti(lista, 'vehiculos', [0]) || null;
      const rOtr = _recomendarCombinadoMulti(lista, 'otros',     [0]) || null;

      return {
        vehiculos: normalizeIndividual(rVeh, 'vehiculos'),
        otros:     normalizeIndividual(rOtr, 'otros')
      };
    }

    // Caso 1: (lista, modo, idx)
    if (Array.isArray(arg1)) {
      const lista = arg1;
      const idx   = (typeof idxOpt === "number" ? idxOpt : 0);
      const r = _recomendarCombinadoMulti(lista, modo, [idx]) || null;
      return normalizeIndividual(r, modo);
    }

    // Caso 2: (item, modo)
    const item = arg1;
    if (!item) return null;
    const r = _recomendarCombinadoMulti([item], modo, [0]) || null;
    return normalizeIndividual(r, modo);

  } catch (e) {
    console && console.warn && console.warn("[dep]_recomendarIndividual delega en _recomendarCombinadoMulti:", e);
    return null;
  }
}



function mostrarResultadosPorCategoria(lista) {
    
    const contenedor = document.getElementById("resultado");
    contenedor.innerHTML = ""; // Limpiar todo
		const fmt2 = (v) => {
    	const n = Number(v);
			return Number.isFinite(n) ? n.toFixed(2) : v;
		};
		const tabla2d = (t) => (t || []).map(row => {
			const out = {};
			for (const [k, val] of Object.entries(row)) {
				// preserva 'hora' tal cual; el resto numérico a 2 decimales
				if (k === 'hora') { out[k] = val; continue; }
				out[k] = Number.isFinite(Number(val)) ? Number(val).toFixed(2) : val;
			}
			return out;
		});


    // Si hay más de una categoría, mostrar primero el resumen total combinado
    if (lista.length > 1) {
        contenedor.insertAdjacentHTML('beforeend', `<h2>Resumen Total Combinado</h2>`);
        mostrarResumenTotal(lista); 
        
    }

    const esCombinado = lista.length > 1;

    lista.forEach((item, i) => {
        const r = item.resultado;

        let html = `<div class="resumen-categoria" style="margin-bottom: 20px;">`;
        html += `<h3>${i + 1}. ${item.subtipo}</h3>`;

        // Agrupamos campos especiales que se mostrarán con nombre personalizado
        const camposPersonalizados = [
                { clave: "numero", etiqueta: "Número de Unidades" },
                { clave: "numeroHabitaciones", etiqueta: "Número de Unidades" },
                { clave: "numdepartamentos", etiqueta: "Número de Unidades" },
                { clave: "numEstudiantes", etiqueta: "Número de Unidades" },
                { clave: "superficie", etiqueta: "Superficie útil calculada", sufijo: " m²" },
                { clave: "rango", etiqueta: "Rango de Superficie" },
                { clave: "numDispensadores", etiqueta: "Número de Dispensadores" },
                { clave: "numLineas", etiqueta: "Número de Líneas de Revisión" },
                { clave: "numDarsena", etiqueta: "Dársena" },                
                { clave: "numAsientos", etiqueta: "Número de Asientos" }
        ];

        camposPersonalizados.forEach(campo => {
					if (r[campo.clave] !== undefined && r[campo.clave] !== null && r[campo.clave] !== "") {
						const valor = fmt2(r[campo.clave]);
						html += `<p><strong>${campo.etiqueta}:</strong> ${valor}${campo.sufijo || ""}</p>`;
					}
				});

        // Luego seguimos con etiquetas generales
        const posiblesEtiquetas = [
                "escala", "escalaProyecto", "escala_proyecto", "escala_de_proyecto",
                "nivel","nivelEducativo", "nivel_educativo", "numEstudiantes",
                 "estudiantes", "dispensadores"
        ];

        posiblesEtiquetas.forEach(etiqueta => {
            if (r[etiqueta]) {
                    let nombreFormateado;

                    if (etiqueta === "nivelEducativo") {
                            nombreFormateado = "Nivel Educativo";
                    } else if (etiqueta.includes("escala")) {
                            nombreFormateado = "Escala del Proyecto";
                    } else if (etiqueta.includes("numEstudiantes")) {
                            nombreFormateado = "Número de Estudiantes";
                    } else {
                            nombreFormateado = etiqueta
                                    .replace(/_/g, ' ')
                                    .replace(/([A-Z])/g, ' $1')
                                    .replace(/\s+/g, ' ')
                                    .trim();
                            nombreFormateado = nombreFormateado.charAt(0).toUpperCase() + nombreFormateado.slice(1);
                    }

                    html += `<p><strong>${nombreFormateado}:</strong> ${r[etiqueta]}</p>`;
            }
        });
        // Delegación sobre el contenedor principal
        if (!contenedor.dataset.boundDetalle) {
          contenedor.dataset.boundDetalle = "1";
          contenedor.addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-detalle');
            if (!btn || !contenedor.contains(btn)) return;
            const index = btn.dataset.index;                   // "0","1","total","reco"
            const detalle = document.getElementById(`detalle-${index}`);
            if (!detalle) return;
            const visible = getComputedStyle(detalle).display !== 'none';
            detalle.style.display = visible ? 'none' : 'block';
            btn.textContent = visible
              ? (index === 'reco' ? 'Ver Recomendación' : 'Ver Detalle')
              : (index === 'reco' ? 'Ocultar Recomendación' : 'Ocultar Detalle');
          });
        }



        if (!esCombinado) {
            html += `
                <h4>Resumen de Viajes Máximos y Tipo de IMIV</h4>
                <table>
                    <thead>
                        <tr>
                            <th>Modo</th>
                            <th>Total de Viajes</th>
                            <th>Requiere IMIV</th>
                            <th>Área de Influencia</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Privado</td>
                            <td>${Math.round(r.maxPrivadoTotal)}</td>
                            <td>${r.tipoIMIV_Vehiculos}</td>
                            <td>${r.areaDeInfluenciaVehiculos}</td>
                    </tr>
                    <tr>
                            <td>Otros Modos (Público + Peatón + Ciclo)</td>
                            <td>${Math.round(r.maxOtrosTotal)}</td>
                            <td>${r.tipoIMIV_Otros}</td>
                            <td>${r.areaDeInfluenciaOtros}</td>
                    </tr>
                    </tbody>
                </table>
                
                
                <div style="border:1px solid #eee; padding:8px; border-radius:6px; margin-top:10px;">
                    <h5 style="margin:0 0 6px 0;">Recomendaciones</h5>
                    ${bloqueRecomendacionMulti(r.recomendacionVehiculos, "vehiculos")}
                    ${bloqueRecomendacionMulti(r.recomendacionOtros, "otros")}
                </div>
        
            `;
        } else {
            html += `<p><em>Esta categoría forma parte de un análisis combinado. Presiona para ver el detalle.</em></p>`;
        }
        

        // Agrega botón y detalle (siempre)
        html += `
            <button class="btn-detalle" data-index="${i}" style="margin-top:10px;">Ver Detalle</button>
            <div class="detalle-viajes" id="detalle-${i}" style="display: none; margin-top:10px;">
                ${generarTablaHTML(r.tablaEntrada, `Viajes de Entrada por Horario`)}
                ${generarTablaHTML(r.tablaSalida, `Viajes de Salida por Horario`)}
                ${generarTablaHTML(r.tablaTotal, `Viajes Totales por Horario (Entrada + Salida)`)}
            </div>
        `;

        html += `</div>`;
        contenedor.insertAdjacentHTML('beforeend', html);
    });

}

function mostrarResumenTotal(lista) {
  if (lista.length <= 1) return;

  // 1) Tomamos el contenedor general
  const contenedor = document.getElementById("resultado");

  // 2) Creamos/recuperamos un único “root” para el combinado
  let root = document.getElementById("resumen-combinado");
  if (!root) {
    root = document.createElement("div");
    root.id = "resumen-combinado";
    contenedor.appendChild(root);
  }

  // 3) Construimos la serie combinada
  const resumen = {};
  lista.forEach(item => {
    item.resultado.tablaTotal.forEach(viaje => {
      if (!resumen[viaje.hora]) {
        resumen[viaje.hora] = { privado: 0, publico: 0, peaton: 0, ciclo: 0 };
      }
      resumen[viaje.hora].privado += viaje.privado;
      resumen[viaje.hora].publico += viaje.publico;
      resumen[viaje.hora].peaton  += viaje.peaton;
      resumen[viaje.hora].ciclo   += viaje.ciclo;
    });
  });

  const resumenArray = Object.keys(resumen).map(hora => ({
    hora,
    privado: resumen[hora].privado,
    publico: resumen[hora].publico,
    peaton:  resumen[hora].peaton,
    ciclo:   resumen[hora].ciclo
  }));

  // 4) Picos combinados (redondeo 2d antes de comparar)
  const p2 = v => Math.round(v * 100) / 100;

  let maxPrivadoTotal = 0;
  let maxOtrosTotal   = 0;
  resumenArray.forEach(r => {
    const totalPrivado = p2(r.privado);
    const totalOtros   = p2(r.publico) + p2(r.peaton) + p2(r.ciclo);
    if (totalPrivado > maxPrivadoTotal) maxPrivadoTotal = totalPrivado;
    if (totalOtros   > maxOtrosTotal)   maxOtrosTotal   = totalOtros;
  });

  // 5) IMIV + áreas de influencia (vehículos necesita tipoCrec si >1000)
  const tipoIMIV_Vehiculos = determinarTipoIMIVVehiculos(maxPrivadoTotal);
  const tipoIMIV_Otros     = determinarTipoIMIVOtros(maxOtrosTotal);

  let tipoCrecimientoUnico = null;
  let conflicto = false;
  if (maxPrivadoTotal > 1000) {
    for (const cat of lista) {
      const t = cat.inputs?.tipoCrecimiento;
      if (!t) { conflicto = true; break; }
      if (!tipoCrecimientoUnico) tipoCrecimientoUnico = t;
      else if (tipoCrecimientoUnico !== t) { conflicto = true; break; }
    }
  }

  let areaDeInfluenciaVehiculos;
  if (maxPrivadoTotal > 1000) {
    areaDeInfluenciaVehiculos = !conflicto && tipoCrecimientoUnico
      ? determinarAreaDeInfluenciaVehiculos(maxPrivadoTotal, tipoCrecimientoUnico)
      : "⚠ Inconsistencia en tipo de crecimiento";
  } else {
    areaDeInfluenciaVehiculos = determinarAreaDeInfluenciaVehiculos(maxPrivadoTotal);
  }
  const areaDeInfluenciaOtros = determinarAreaDeInfluenciaOtros(maxOtrosTotal);

  // 6) Pintamos SIEMPRE la tabla resumen y dejamos placeholders para recomendaciones.
  root.innerHTML = `
    <h3>Resumen Total Combinado</h3>
    <h4>Resumen de Viajes Máximos y Tipo de IMIV (Combinado)</h4>

    <table>
      <thead>
        <tr>
          <th>Modo</th>
          <th>Total de Viajes</th>
          <th>Tipo de IMIV</th>
          <th>Área de Influencia</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Privado</td>
          <td>${Math.round(maxPrivadoTotal)}</td>
          <td>${tipoIMIV_Vehiculos}</td>
          <td>${areaDeInfluenciaVehiculos}</td>
        </tr>
        <tr>
          <td>Otros Modos (Público + Peatón + Ciclo)</td>
          <td>${Math.round(maxOtrosTotal)}</td>
          <td>${tipoIMIV_Otros}</td>
          <td>${areaDeInfluenciaOtros}</td>
        </tr>
      </tbody>
    </table>

    <button class="btn-detalle" data-index="total" style="margin-top:10px;">Ver Detalle</button>
    <div class="detalle-viajes" id="detalle-total" style="display:none; margin-top:10px;">
      ${generarTablaHTML(resumenArray, "Detalle Horario Combinado (Entrada + Salida)")}
    </div>

    <!-- Botón toggle para recomendaciones (mismo patrón que Ver Detalle) -->
    <button class="btn-detalle" data-index="reco" style="margin-top:10px;">
        Ver Recomendación
    </button>

    <!-- Panel que se muestra/oculta con el botón anterior -->
    <div id="detalle-reco" style="display:none; margin-top:10px;">
        <h4 style="margin-top:0;">Recomendaciones (Combinado)</h4>

        <!-- Recuadro Vehículos: selector arriba, resultado abajo -->
        <div style="border:1px solid #ddd; border-radius:6px; margin-bottom:12px; overflow:hidden;">
            <div style="background:#f6f8fa; padding:8px 12px; border-bottom:1px solid #ddd; display:flex; align-items:center; gap:8px;">
                <b style="flex-shrink:0;">🚗 Vehículos</b>
                <div id="opt-vehiculos" style="flex:1;"></div>
            </div>
            <div id="rec-comb-veh" style="padding:10px;">
                <p style="margin:0;"><em>Seleccione categorías y pulse "Calcular recomendación óptima".</em></p>
            </div>
        </div>

        <!-- Recuadro Otros Modos: selector arriba, resultado abajo -->
        <div style="border:1px solid #ddd; border-radius:6px; overflow:hidden;">
            <div style="background:#f6f8fa; padding:8px 12px; border-bottom:1px solid #ddd; display:flex; align-items:center; gap:8px;">
                <b style="flex-shrink:0;">🚶 Otros Modos</b>
                <div id="opt-otros" style="flex:1;"></div>
            </div>
            <div id="rec-comb-otros" style="padding:10px;">
                <p style="margin:0;"><em>Seleccione categorías y pulse "Calcular recomendación óptima".</em></p>
            </div>
        </div>
    </div>

  `;

  // Restaurar estado del panel de recomendaciones si ya se abrió antes
  const panelReco = root.querySelector('#detalle-reco');
  const btnReco   = root.querySelector('.btn-detalle[data-index="reco"]');
  const recoVisible = root.dataset.recoVisible === '1';
  panelReco.style.display = recoVisible ? 'block' : 'none';
  btnReco.textContent = recoVisible ? 'Ocultar Recomendación' : 'Ver Recomendación';

  contenedor.insertAdjacentHTML('beforeend', `
  <div id="rec-vehiculos" style="margin-bottom:12px;"></div>
  <div id="rec-otros"></div>
  `);

  // 8) Dibujamos los selectores, **conectados** a los bloques de salida.
  renderSelectorOptimizables(lista, "vehiculos", "opt-vehiculos", "rec-comb-veh");
  renderSelectorOptimizables(lista, "otros",     "opt-otros",     "rec-comb-otros");
}

function generarTablaHTML(data, titulo) {
    let html = `<h4>${titulo}</h4>`;
    html += `<table><thead><tr><th>Hora</th><th>Privado</th><th>Público</th><th>Peatón</th><th>Ciclo</th></tr></thead><tbody>`;

    // Determinar cuál fila tiene el mayor total
    let maxSuma = -Infinity;
    let filaMaxIndex = -1;

    const filas = data.map((row, index) => {
        const suma = parseFloat(row.privado) + parseFloat(row.publico) + parseFloat(row.peaton) + parseFloat(row.ciclo);
        if (suma > maxSuma) {
            maxSuma = suma;
            filaMaxIndex = index;
        }
        return { ...row, suma };
    });

    filas.forEach((row, index) => {
        const enNegrita = index === filaMaxIndex;
        const wrap = (v) => enNegrita ? `<strong>${v}</strong>` : v;

        html += `<tr>
            <td>${wrap(row.hora)}</td>
            <td>${wrap(parseFloat(row.privado).toFixed(2))}</td>
            <td>${wrap(parseFloat(row.publico).toFixed(2))}</td>
            <td>${wrap(parseFloat(row.peaton).toFixed(2))}</td>
            <td>${wrap(parseFloat(row.ciclo).toFixed(2))}</td>
        </tr>`;
    });

    html += "</tbody></table>";
    return html;
}
document.addEventListener("input", function (e) {
    if (
        e.target.dataset.index !== undefined &&
        e.target.dataset.field !== undefined
    ) {
        const index = parseInt(e.target.dataset.index);
        const field = e.target.dataset.field;

        let value;

        if (e.target.tagName === "SELECT") {
            value = e.target.value;
        } else {
            value = parseFloat(e.target.value);
            if (isNaN(value)) value = 0;
        }

        categoriasAgregadas[index].inputs[field] = value;

    }
});