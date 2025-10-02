# WSDC Registry - World Swing Dance Council Points Lookup

A modern, responsive web application for searching and viewing World Swing Dance Council (WSDC) registry points and competition history for registered dancers.

## Features

- **Dancer Search**: Real-time autocomplete search for dancers by name
- **Competition History**: View detailed competition results and points for each dancer
- **Role-based Display**: Separate tracking for leaders and followers
- **Level Organization**: Points organized by dance style and skill level (NOV, INT, ADV, ALL)
- **Modern UI**: Beautiful, responsive design with dark/light mode toggle
- **Real-time Data**: Live data from the official WSDC points system

## Technology Stack

- **Framework**: Next.js 14.2.32 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS with custom animations
- **UI Components**: Radix UI primitives with custom styling
- **Icons**: Lucide React
- **Fonts**: Inter and JetBrains Mono

## Prerequisites

Before running this application, make sure you have the following installed:

- Node.js (version 18 or higher)
- npm or pnpm package manager

## Installation

1. **Clone the repository** (if not already done):

   ```bash
   git clone <repository-url>
   cd registry-points
   ```

2. **Install dependencies**:

   ```bash
   npm install
   ```

   or

   ```bash
   pnpm install
   ```

3. **Verify installation**:
   ```bash
   npm run build
   ```

## Running the Application

### Development Mode

To start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### Production Mode

To build and run the production version:

```bash
# Build the application
npm run build

# Start the production server
npm start
```

## How It Works

### Architecture

The application consists of:

1. **Frontend**: React components with TypeScript
2. **API Routes**: Next.js API routes for data fetching
3. **External API**: Integration with WSDC points system

### Data Flow

1. **Search**: User types in the search box
2. **Autocomplete**: API call to `/api/autocomplete` for suggestions
3. **Dancer Selection**: User selects a dancer from suggestions
4. **Data Fetching**: API call to `/api/dancer` for detailed information
5. **Display**: Competition history and points are displayed

### API Endpoints

- `GET /api/autocomplete?q={query}` - Returns dancer suggestions based on search query
- `POST /api/dancer` - Returns detailed dancer information including competition history

### External Dependencies

The application integrates with the official WSDC points system:

- Autocomplete: `https://points.worldsdc.com/lookup2020/autocomplete`
- Dancer Data: `https://points.worldsdc.com/lookup2020/find`

## Project Structure

```
registry-points/
├── app/
│   ├── api/
│   │   ├── autocomplete/
│   │   │   └── route.ts          # Autocomplete API endpoint
│   │   └── dancer/
│   │       └── route.ts          # Dancer data API endpoint
│   ├── globals.css               # Global styles and CSS variables
│   ├── layout.tsx                # Root layout component
│   ├── loading.tsx               # Loading component
│   └── page.tsx                  # Main application page
├── components/
│   └── ui/                       # Reusable UI components
├── hooks/                        # Custom React hooks
├── lib/
│   └── utils.ts                  # Utility functions
├── public/                       # Static assets
├── next.config.mjs               # Next.js configuration
├── package.json                  # Dependencies and scripts
├── tsconfig.json                 # TypeScript configuration
└── README.md                     # This file
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Configuration

### Environment Variables

No environment variables are required for basic functionality. The application uses public APIs from the WSDC points system.

### Customization

- **Styling**: Modify `app/globals.css` for global styles
- **Components**: Customize UI components in `components/ui/`
- **API**: Modify API routes in `app/api/` for different data sources

## Troubleshooting

### Common Issues

1. **Build Errors**: Ensure all dependencies are installed with `npm install`
2. **TypeScript Errors**: Check that `next-env.d.ts` exists and TypeScript is properly configured
3. **API Errors**: Verify network connectivity and that WSDC APIs are accessible

### Development Tips

- Use `npm run build` to check for build errors before deployment
- Check browser console for client-side errors
- Use Next.js development tools for debugging

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is for educational and informational purposes. Please respect the WSDC data usage policies.

## Support

For issues or questions:

1. Check the troubleshooting section above
2. Review the Next.js documentation
3. Check the WSDC points system status

## Acknowledgments

- World Swing Dance Council for providing the points data API
- Next.js team for the excellent framework
- Radix UI for accessible component primitives
- Tailwind CSS for the utility-first styling approach
