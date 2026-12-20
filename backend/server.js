const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Get all recipes
app.get('/api/recipes', async (req, res) => {
  try {
    const rows = await db.allRecipes();
    res.json(rows);
  } catch (err) {
    console.error('Error fetching recipes:', err);
    res.status(500).json({ error: 'Failed to fetch recipes' });
  }
});

// Get single recipe by ID
app.get('/api/recipes/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const row = await db.recipeById(id);
    if (!row) {
      res.status(404).json({ error: 'Recipe not found' });
      return;
    }
    res.json(row);
  } catch (err) {
    console.error('Error fetching recipe:', err);
    res.status(500).json({ error: 'Failed to fetch recipe' });
  }
});

// Create new recipe
app.post('/api/recipes', async (req, res) => {
  const { name, ingredients, instructions, cookTime } = req.body;

  if (!name || !ingredients || !instructions || !cookTime) {
    res.status(400).json({ error: 'All fields are required' });
    return;
  }

  try {
    const recipe = await db.createRecipe({ name, ingredients, instructions, cookTime });
    res.status(201).json(recipe);
  } catch (err) {
    console.error('Error creating recipe:', err);
    res.status(500).json({ error: 'Failed to create recipe' });
  }
});

// Delete recipe
app.delete('/api/recipes/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const changes = await db.deleteRecipe(id);
    if (changes === 0) {
      res.status(404).json({ error: 'Recipe not found' });
      return;
    }
    res.json({ message: 'Recipe deleted successfully' });
  } catch (err) {
    console.error('Error deleting recipe:', err);
    res.status(500).json({ error: 'Failed to delete recipe' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    port: PORT 
  });
});

db.initialize().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Recipe API server running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
  });
}).catch((err) => {
  console.error('Failed to initialize recipe database:', err);
  process.exitCode = 1;
});