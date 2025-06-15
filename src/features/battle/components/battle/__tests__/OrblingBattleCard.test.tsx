import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OrblingBattleCard } from '../OrblingBattleCard';
import type { Orbling } from '@/features/battle/services/BattleStateService';

// Mock the dependencies
jest.mock('@/components/ui/editable-name', () => ({
  EditableName: ({ initialName, onSave, disabled, externalTriggerRef }: any) => (
    <div data-testid="editable-name">
      <span>{initialName}</span>
      <button 
        data-testid="edit-button" 
        onClick={() => !disabled && onSave('New Name')}
        disabled={disabled}
      >
        Edit
      </button>
    </div>
  ),
}));

jest.mock('@/features/orbling/components/orbling/OrblingDisplay', () => ({
  OrblingDisplay: ({ orbling }: any) => (
    <div data-testid="orbling-display">
      {orbling.name} ({orbling.role})
    </div>
  ),
}));

jest.mock('@/components/icons', () => ({
  getRoleIconComponent: () => () => <div data-testid="role-icon" />,
  Icons: {
    Knight: () => <div data-testid="knight-icon" />,
    PencilIcon: ({ onClick }: any) => (
      <div data-testid="pencil-icon" onClick={onClick}>Edit</div>
    ),
  },
}));

describe('OrblingBattleCard', () => {
  const mockUpdateOrblingName = jest.fn();
  
  const defaultOrbling: Orbling = {
    id: 123,
    name: 'Test Orbling',
    role: 'Warrior',
    isPlayer: true,
    currentHp: 80,
    maxHp: 100,
    currentMp: 30,
    maxMp: 50,
    defending: false,
    atk: 10,
    def: 5,
    spd: 7,
    int: 6,
    level: 1,
    exp: 0,
    skills: [],
    equipment: {},
    battleStats: { wins: 0, losses: 0 },
  };

  const mockOnClick = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders orbling information correctly', () => {
    render(
      <OrblingBattleCard 
        orbling={defaultOrbling} 
        updateOrblingName={mockUpdateOrblingName}
      />
    );

    // Check that the orbling display is rendered
    expect(screen.getByTestId('orbling-display')).toBeInTheDocument();
    
    // Check that HP and MP values are displayed correctly
    expect(screen.getByText('HP:')).toBeInTheDocument();
    expect(screen.getByText('80/100')).toBeInTheDocument();
    expect(screen.getByText('MP:')).toBeInTheDocument();
    expect(screen.getByText('30/50')).toBeInTheDocument();
    
    // Check that the role badge is displayed
    expect(screen.getByText('Warrior')).toBeInTheDocument();
  });

  it('applies correct styling when selected', () => {
    const { container } = render(
      <OrblingBattleCard 
        orbling={defaultOrbling} 
        updateOrblingName={mockUpdateOrblingName}
        isSelected={true}
      />
    );

    // Check for the selected class (scale-105)
    const card = container.firstChild as HTMLElement;
    expect(card.className).toContain('scale-105');
  });

  it('applies correct styling when targetable', () => {
    const { container } = render(
      <OrblingBattleCard 
        orbling={defaultOrbling} 
        updateOrblingName={mockUpdateOrblingName}
        isTargetable={true}
      />
    );

    // Check for the targetable class (cursor-pointer)
    const card = container.firstChild as HTMLElement;
    expect(card.className).toContain('cursor-pointer');
  });

  it('applies correct styling when current actor', () => {
    const { container } = render(
      <OrblingBattleCard 
        orbling={defaultOrbling} 
        updateOrblingName={mockUpdateOrblingName}
        isCurrentActor={true}
      />
    );

    // Check for the current actor class (ring-yellow-400)
    const card = container.firstChild as HTMLElement;
    expect(card.className).toContain('ring-yellow-400');
  });

  it('applies correct styling when defeated', () => {
    const { container } = render(
      <OrblingBattleCard 
        orbling={defaultOrbling} 
        updateOrblingName={mockUpdateOrblingName}
        isDefeated={true}
      />
    );

    // Check for the defeated class (opacity-50)
    const card = container.firstChild as HTMLElement;
    expect(card.className).toContain('opacity-50');
    
    // Check for the defeated text
    expect(screen.getByText('Defeated')).toBeInTheDocument();
  });

  it('shows defending badge when orbling is defending', () => {
    render(
      <OrblingBattleCard 
        orbling={{ ...defaultOrbling, defending: true }} 
        updateOrblingName={mockUpdateOrblingName}
      />
    );

    // Check for the defending badge
    expect(screen.getByText('Defending')).toBeInTheDocument();
    expect(screen.getByTestId('knight-icon')).toBeInTheDocument();
  });

  it('calls onClick when clicked and orbling is targetable', () => {
    render(
      <OrblingBattleCard 
        orbling={defaultOrbling} 
        updateOrblingName={mockUpdateOrblingName}
        onClick={mockOnClick}
        isTargetable={true}
      />
    );

    fireEvent.click(screen.getByTestId('orbling-display').parentElement!);
    expect(mockOnClick).toHaveBeenCalledTimes(1);
  });

  it('does not call onClick when clicked but orbling is not targetable', () => {
    render(
      <OrblingBattleCard 
        orbling={defaultOrbling} 
        updateOrblingName={mockUpdateOrblingName}
        onClick={mockOnClick}
        isTargetable={false}
      />
    );

    fireEvent.click(screen.getByTestId('orbling-display').parentElement!);
    expect(mockOnClick).not.toHaveBeenCalled();
  });

  it('does not call onClick when clicked but orbling is defeated', () => {
    render(
      <OrblingBattleCard 
        orbling={defaultOrbling} 
        updateOrblingName={mockUpdateOrblingName}
        onClick={mockOnClick}
        isTargetable={true}
        isDefeated={true}
      />
    );

    fireEvent.click(screen.getByTestId('orbling-display').parentElement!);
    expect(mockOnClick).not.toHaveBeenCalled();
  });

  it('allows name editing for player orblings', () => {
    render(
      <OrblingBattleCard 
        orbling={defaultOrbling} 
        updateOrblingName={mockUpdateOrblingName}
      />
    );

    // Check that the pencil icon is present for player orblings
    expect(screen.getByTestId('pencil-icon')).toBeInTheDocument();
    
    // Simulate clicking the edit button in the mocked EditableName component
    fireEvent.click(screen.getByTestId('edit-button'));
    
    // Check that updateOrblingName was called with the correct parameters
    expect(mockUpdateOrblingName).toHaveBeenCalledWith(123, 'New Name');
  });

  it('does not allow name editing for enemy orblings', () => {
    render(
      <OrblingBattleCard 
        orbling={{ ...defaultOrbling, isPlayer: false }} 
        updateOrblingName={mockUpdateOrblingName}
      />
    );

    // Check that the pencil icon is not present for enemy orblings
    expect(screen.queryByTestId('pencil-icon')).not.toBeInTheDocument();
    
    // The edit button should be disabled for enemy orblings
    const editButton = screen.getByTestId('edit-button');
    expect(editButton).toBeDisabled();
  });
});
