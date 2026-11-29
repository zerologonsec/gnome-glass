# GNOME Glass

Escritorio GNOME con aspecto parecido a macOS, basado en la extensión [Liquid Glass](https://github.com/ryohsuke1231/liquid-glass).
Probado en CachyOS con GNOME Shell 51 (Wayland).

## Capturas

![Escritorio](assets/escritorio.png)

| Calendario | Menú de aplicaciones |
|---|---|
| ![Calendario](assets/calendario.gif) | ![Menú de aplicaciones](assets/menu-apps.gif) |

| Ajustes rápidos | Clic derecho |
|---|---|
| ![Ajustes rápidos](assets/ajustes-rapidos.gif) | ![Clic derecho](assets/clic-derecho.gif) |

## Qué incluye

- **Liquid Glass**, con cambios propios: cristal en los menús del clic derecho (escritorio y barra de título) y en Alt+Tab,
  con la animación de gota; el texto de «Mostrar aplicaciones» ya no queda borroso; el dock no muestra nombres.
- **Menú de aplicaciones** con categorías y el logo de Arch en la barra (extensión `apps-menu` modificada).
- **GNOME Glass · Menús**: calendario centrado, menú de apagado con Super+Escape, y los estilos de la barra translúcida,
  las notificaciones del calendario y el dock transparente.
- **GNOME Glass · Recuperación de ventanas**: recoloca las ventanas al desconectar un monitor.
- Extensiones de extensions.gnome.org (lista en `extensions.txt`): Dash to Dock, Blur my Shell, Just Perfection,
  Magic Lamp y Rounded Window Corners Reborn.
- Ajustes de todo lo anterior (`dconf/`), tema adw-gtk3-dark, iconos WhiteSur-dark, cursor Bibata Modern Ice y fuente Inter.

## Instalar

```bash
git clone https://github.com/zerologonsec/gnome-glass.git ~/Proyectos/GNOME-Glass
cd ~/Proyectos/GNOME-Glass
./install.sh --dry-run   # muestra lo que haría
./install.sh
```

Después, cierra sesión y vuelve a entrar. El script pide la contraseña de `sudo` solo para instalar paquetes con pacman.

## Actualizar los ajustes guardados

Tras cambiar algo en el escritorio:

```bash
for p in liquid-glass dash-to-dock blur-my-shell just-perfection rounded-window-corners-reborn; do
  dconf dump /org/gnome/shell/extensions/$p/ > dconf/$p.ini
done
```

## Licencias

Liquid Glass es MIT (ver su `LICENSE`); `apps-menu` es GPL-2.0-or-later (ver su `COPYING`).
