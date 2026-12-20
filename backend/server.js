const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 5000;
const databaseReady = db.initialize();

app.use(cors());
app.use(express.json());

app.get('/api/recipes', async (req, res) => {
  try {
    await databaseReady;
    res.json(await db.allRecipes());
  } catch (error) {
    console.error('Error fetching recipes:', error);
    res.status(500).json({ error: 'Failed to fetch recipes' });
  }
});

app.get('/api/recipes/:id', async (req, res) => {
  try {
    await databaseReady;
    const recipe = await db.recipeById(req.params.id);
    if (!recipe) {
      res.status(404).json({ error: 'Recipe not found' });
      return;
    }
    res.json(recipe);
  } catch (error) {
    console.error('Error fetching recipe:', error);
    res.status(500).json({ error: 'Failed to fetch recipe' });
  }
});

app.post('/api/recipes', async (req, res) => {
  const { name, ingredients, instructions, cookTime } = req.body;
  if (!name || !ingredients || !instructions || !cookTime) {
    res.status(400).json({ error: 'All fields are required' });
    return;
  }

  try {
    await databaseReady;
    res.status(201).json(await db.createRecipe({ name, ingredients, instructions, cookTime }));
  } catch (error) {
    console.error('Error creating recipe:', error);
    res.status(500).json({ error: 'Failed to create recipe' });
  }
});

app.delete('/api/recipes/:id', async (req, res) => {
  try {
    await databaseReady;
    const changes = await db.deleteRecipe(req.params.id);
    if (changes === 0) {
      res.status(404).json({ error: 'Recipe not found' });
      return;
    }
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting recipe:', error);
    res.status(500).json({ error: 'Failed to delete recipe' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    port: PORT
  });
});

if (process.env.NODE_ENV !== 'test') {
  databaseReady.then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Recipe API server running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });
  }).catch((error) => {
    console.error('Failed to initialize recipe database:', error);
    process.exitCode = 1;
  });
}

module.exports = app;
