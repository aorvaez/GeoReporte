import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../components/Button';
import { HazardTape } from '../components/HazardTape';

describe('Button', () => {
  it('muestra su etiqueta como botón accesible', () => {
    render(<Button label="Guardar reporte" onPress={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Guardar reporte' })).toBeTruthy();
  });

  it('llama a onPress al tocarlo', () => {
    const onPress = jest.fn();
    render(<Button label="Ingresar" onPress={onPress} />);

    fireEvent.press(screen.getByRole('button', { name: 'Ingresar' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('no responde al tocarlo cuando está deshabilitado', () => {
    const onPress = jest.fn();
    render(<Button label="Enviando" onPress={onPress} disabled />);

    fireEvent.press(screen.getByRole('button', { name: 'Enviando' }));

    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Enviando' })).toBeDisabled();
  });
});

describe('HazardTape', () => {
  it('es decorativa: queda oculta para los lectores de pantalla', () => {
    render(<HazardTape height={8} />);

    expect(screen.UNSAFE_getByProps({ accessibilityElementsHidden: true })).toBeTruthy();
    expect(screen.queryByRole('text')).toBeNull();
  });
});
