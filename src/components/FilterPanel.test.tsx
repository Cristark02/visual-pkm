import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import FilterPanel from './FilterPanel';
import Toolbar from './Toolbar';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';

const setup = () => {
  render(<><Toolbar /><FilterPanel /></>);
  fireEvent.click(screen.getByRole('button', { name: 'Filtros' }));
  fireEvent.click(screen.getByRole('button', { name: /Avanzado/ }));
};

describe('FilterPanel', () => {
  beforeEach(() => {
    useStore.getState().clearDocument();
    act(() => useUI.setState({ filterOpen: false }));
  });
  afterEach(cleanup);

  it('cada desplegable tiene su etiqueta y el botón indica cuántos filtros hay', () => {
    setup();
    fireEvent.change(screen.getByLabelText('Género'), { target: { value: 'Mujer' } });
    fireEvent.click(screen.getByLabelText('Personas sin foto'));
    expect(screen.getByLabelText('Grupo')).toBeInTheDocument();
    expect(screen.getByLabelText('Tipo de elemento')).toBeInTheDocument();
    expect(screen.getByLabelText('Modo Temporal')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Filtros: 2 en uso' })).toHaveTextContent('(2)');
    fireEvent.click(screen.getByText('Restablecer todo'));
    expect(screen.getByText('Mostrando todo')).toBeInTheDocument();
  });

  it('Escape lo cierra desde un campo y devuelve el foco al botón', () => {
    setup();
    fireEvent.keyDown(screen.getByLabelText('Género'), { key: 'Escape' });
    expect(screen.queryByLabelText('Género')).toBeNull();
    expect(screen.getByRole('button', { name: 'Filtros' })).toHaveFocus();
  });
});
