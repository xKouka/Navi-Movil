# Navi Caja · teléfono

App de teléfono de Navi Caja (React Native con Expo). Usa el mismo Supabase y la misma lógica que la web ([xKouka/Navi](https://github.com/xKouka/Navi)).

Pantallas: Hoy, Stock, Vender → Cobrar (con captura del pago y tasa del cobro), Fiados con la ficha de cada cliente y sus abonos, Clientes, la tasa BCV y Más. Se entra con el correo y un código de 6 dígitos.

## Empezar

1. `npm install`
2. Copia `.env.example` a `.env.local` y pon la URL y la clave **publishable** de Supabase (nunca la secret).
3. `npx expo start` y abre el proyecto con **Expo Go** en el iPhone.

Modo demo, con datos inventados y sin tocar Supabase:

```
EXPO_PUBLIC_NAVI_DEMO=1 npx expo start --web
```

En la demo la entrada acepta cualquier código de 6 dígitos.

## Lógica compartida

`src/compartido/` es una copia de `packages/core` y `packages/datos` de la web. Para traer la última versión (con el repo de la web al lado, en `../navi-caja`):

```
npm run sincronizar
```

No se edita a mano: los cambios se hacen en la web y se sincronizan.
