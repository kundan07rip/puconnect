import React from 'react';

// This is a reusable wrapper that makes anything look like Glass
const Card = ({ children, className }) => {
  return (
    <div className={`glass rounded-2xl p-6 ${className}`}>
      {children}
    </div>
  );
};

export default Card;