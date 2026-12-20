import React, { useState, useEffect, useRef } from 'react'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function App() {
  const [recipes, setRecipes] = useState([])
  const [newRecipe, setNewRecipe] = useState({
    name: '',
    ingredients: '',
    instructions: '',
    cookTime: ''
  })
  const [loading, setLoading] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const recipeRequest = useRef(0)

  useEffect(() => {
    fetchRecipes()
  }, [])

  const fetchRecipes = async () => {
    const requestId = ++recipeRequest.current
    try {
      setLoading(true)
      const response = await fetch(`${API_URL}/api/recipes`)
      if (response.ok) {
        const data = await response.json()
        if (requestId === recipeRequest.current) {
          setRecipes(data)
        }
      }
    } catch (error) {
      console.error('Error fetching recipes:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e) => {
    setNewRecipe({
      ...newRecipe,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')
    try {
      const response = await fetch(`${API_URL}/api/recipes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newRecipe),
      })

      if (!response.ok) {
        throw new Error(`Failed to add recipe (${response.status})`)
      }

      const savedRecipe = await response.json()
      recipeRequest.current += 1
      setRecipes((currentRecipes) => [savedRecipe, ...currentRecipes])
      setNewRecipe({ name: '', ingredients: '', instructions: '', cookTime: '' })
    } catch (error) {
      console.error('Error adding recipe:', error)
      setSubmitError('Could not save your recipe. Please try again.')
    }
  }

  return (
    <div className="App">
      <header className="App-header">
        <h1>🍳 Recipe Sharing App</h1>
        <p>Share your favorite recipes with the world!</p>
      </header>

      <main className="main-content">
        <section className="add-recipe-section">
          <h2>Add New Recipe</h2>
          <form onSubmit={handleSubmit} className="recipe-form">
            <input
              type="text"
              name="name"
              placeholder="Recipe Name"
              value={newRecipe.name}
              onChange={handleInputChange}
              required
            />
            <input
              type="text"
              name="cookTime"
              placeholder="Cook Time (e.g., 30 minutes)"
              value={newRecipe.cookTime}
              onChange={handleInputChange}
              required
            />
            <textarea
              name="ingredients"
              placeholder="Ingredients (one per line)"
              value={newRecipe.ingredients}
              onChange={handleInputChange}
              rows="4"
              required
            />
            <textarea
              name="instructions"
              placeholder="Cooking Instructions"
              value={newRecipe.instructions}
              onChange={handleInputChange}
              rows="6"
              required
            />
            <button type="submit">Add Recipe</button>
            {submitError && <p role="alert">{submitError}</p>}
          </form>
        </section>

        <section className="recipes-section">
          <h2>All Recipes ({recipes.length})</h2>
          {loading ? (
            <p>Loading recipes...</p>
          ) : (
            <div className="recipes-grid">
              {recipes.map((recipe) => (
                <div key={recipe.id} className="recipe-card">
                  <h3>{recipe.name}</h3>
                  <p className="cook-time">⏱️ {recipe.cookTime}</p>
                  <div className="ingredients">
                    <h4>Ingredients:</h4>
                    <ul>
                      {recipe.ingredients.split('\n').filter(ing => ing.trim()).map((ingredient, index) => (
                        <li key={index}>{ingredient.trim()}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="instructions">
                    <h4>Instructions:</h4>
                    <p>{recipe.instructions}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          {recipes.length === 0 && !loading && (
            <p className="no-recipes">No recipes yet. Add the first one above! 👆</p>
          )}
        </section>
      </main>
    </div>
  )
}

export default App