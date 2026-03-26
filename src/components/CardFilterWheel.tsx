import React from 'react';
import styled from 'styled-components';

interface CardFilterWheelProps {
  onFilterChange: (filter: 'Todos' | 'Visa' | 'Mastercard') => void;
  currentFilter: 'Todos' | 'Visa' | 'Mastercard';
}

const CardFilterWheel: React.FC<CardFilterWheelProps> = ({ onFilterChange, currentFilter }) => {
  const options: ('Todos' | 'Visa' | 'Mastercard')[] = ['Todos', 'Visa', 'Mastercard'];

  return (
    <StyledWrapper>
      <div className="filter-container">
        {options.map((option) => (
          <button
            key={option}
            className={`filter-btn ${currentFilter === option ? 'active' : ''}`}
            onClick={() => onFilterChange(option)}
          >
            {option}
          </button>
        ))}
      </div>
    </StyledWrapper>
  );
}

const StyledWrapper = styled.div`
  .filter-container {
    display: flex;
    gap: 12px;
    background: rgba(255, 255, 255, 0.05);
    padding: 8px;
    border-radius: 24px;
    border: 1px solid rgba(255, 255, 255, 0.1);
  }

  .filter-btn {
    padding: 12px 24px;
    border-radius: 16px;
    background: transparent;
    color: rgba(255, 255, 255, 0.4);
    font-family: "Inter", sans-serif;
    font-weight: 800;
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 1px;
    border: 1px solid transparent;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    cursor: pointer;
  }

  .filter-btn:hover {
    color: rgba(255, 255, 255, 0.8);
    background: rgba(255, 255, 255, 0.05);
  }

  .filter-btn.active {
    background: #111;
    color: #fff;
    border-color: rgba(255, 255, 255, 0.2);
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
  }
`;

export default CardFilterWheel;
