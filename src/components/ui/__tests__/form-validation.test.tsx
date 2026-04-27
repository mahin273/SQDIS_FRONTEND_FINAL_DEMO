import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Input } from '../input'
import { Textarea } from '../textarea'

describe('Form Validation Feedback', () => {
  describe('Input Component', () => {
    it('should display error message with aria-describedby', () => {
      const errorMessage = 'This field is required'
      render(<Input error={errorMessage} data-testid="test-input" />)
      
      const input = screen.getByTestId('test-input')
      const errorElement = screen.getByText(errorMessage)
      
      // Check that error message is displayed
      expect(errorElement).toBeInTheDocument()
      
      // Check that input has aria-invalid
      expect(input).toHaveAttribute('aria-invalid', 'true')
      
      // Check that input has aria-describedby pointing to error
      const describedBy = input.getAttribute('aria-describedby')
      expect(describedBy).toBeTruthy()
      expect(errorElement).toHaveAttribute('id', describedBy!)
      
      // Check that error has role="alert"
      expect(errorElement).toHaveAttribute('role', 'alert')
    })

    it('should display success message with aria-describedby', () => {
      const successMessage = 'Valid input'
      render(
        <Input 
          success={true} 
          successMessage={successMessage} 
          data-testid="test-input" 
        />
      )
      
      const input = screen.getByTestId('test-input')
      const successElement = screen.getByText(successMessage)
      
      // Check that success message is displayed
      expect(successElement).toBeInTheDocument()
      
      // Check that input has aria-invalid false
      expect(input).toHaveAttribute('aria-invalid', 'false')
      
      // Check that input has aria-describedby pointing to success
      const describedBy = input.getAttribute('aria-describedby')
      expect(describedBy).toBeTruthy()
      expect(successElement).toHaveAttribute('id', describedBy!)
      
      // Check that success has role="status"
      expect(successElement).toHaveAttribute('role', 'status')
    })

    it('should not have aria-describedby when no error or success', () => {
      render(<Input data-testid="test-input" />)
      
      const input = screen.getByTestId('test-input')
      
      // Check that input has aria-invalid false
      expect(input).toHaveAttribute('aria-invalid', 'false')
      
      // Check that input does not have aria-describedby
      expect(input).not.toHaveAttribute('aria-describedby')
    })

    it('should prioritize error over success message', () => {
      const errorMessage = 'Error message'
      const successMessage = 'Success message'
      
      render(
        <Input 
          error={errorMessage}
          success={true}
          successMessage={successMessage}
          data-testid="test-input" 
        />
      )
      
      const input = screen.getByTestId('test-input')
      
      // Error should be displayed
      expect(screen.getByText(errorMessage)).toBeInTheDocument()
      
      // Success should not be displayed
      expect(screen.queryByText(successMessage)).not.toBeInTheDocument()
      
      // aria-invalid should be true
      expect(input).toHaveAttribute('aria-invalid', 'true')
    })
  })

  describe('Textarea Component', () => {
    it('should display error message with aria-describedby', () => {
      const errorMessage = 'This field is required'
      render(<Textarea error={errorMessage} data-testid="test-textarea" />)
      
      const textarea = screen.getByTestId('test-textarea')
      const errorElement = screen.getByText(errorMessage)
      
      // Check that error message is displayed
      expect(errorElement).toBeInTheDocument()
      
      // Check that textarea has aria-invalid
      expect(textarea).toHaveAttribute('aria-invalid', 'true')
      
      // Check that textarea has aria-describedby pointing to error
      const describedBy = textarea.getAttribute('aria-describedby')
      expect(describedBy).toBeTruthy()
      expect(errorElement).toHaveAttribute('id', describedBy!)
      
      // Check that error has role="alert"
      expect(errorElement).toHaveAttribute('role', 'alert')
    })

    it('should display success message with aria-describedby', () => {
      const successMessage = 'Valid input'
      render(
        <Textarea 
          success={true} 
          successMessage={successMessage} 
          data-testid="test-textarea" 
        />
      )
      
      const textarea = screen.getByTestId('test-textarea')
      const successElement = screen.getByText(successMessage)
      
      // Check that success message is displayed
      expect(successElement).toBeInTheDocument()
      
      // Check that textarea has aria-invalid false
      expect(textarea).toHaveAttribute('aria-invalid', 'false')
      
      // Check that textarea has aria-describedby pointing to success
      const describedBy = textarea.getAttribute('aria-describedby')
      expect(describedBy).toBeTruthy()
      expect(successElement).toHaveAttribute('id', describedBy!)
      
      // Check that success has role="status"
      expect(successElement).toHaveAttribute('role', 'status')
    })

    it('should not have aria-describedby when no error or success', () => {
      render(<Textarea data-testid="test-textarea" />)
      
      const textarea = screen.getByTestId('test-textarea')
      
      // Check that textarea has aria-invalid false
      expect(textarea).toHaveAttribute('aria-invalid', 'false')
      
      // Check that textarea does not have aria-describedby
      expect(textarea).not.toHaveAttribute('aria-describedby')
    })
  })
})
