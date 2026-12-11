import { act, useEffect } from 'react';
import { createRoot, useThree } from '@react-three/fiber';
import { CameraTransition } from '../../src/r3f/components/CameraTransition.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let getState = null;

// minimal stand ins so the R3F root can run in node without a canvas or WebGL context
function createCanvas() {

	return {
		width: 100,
		height: 100,
		style: {},
		addEventListener() {},
		removeEventListener() {},
		getBoundingClientRect: () => ( { left: 0, top: 0, width: 100, height: 100 } ),
	};

}

function createRenderer() {

	return {
		xr: {
			enabled: false,
			isPresenting: false,
			addEventListener() {},
			removeEventListener() {},
			setAnimationLoop() {},
		},
		shadowMap: {},
		setAnimationLoop() {},
		setPixelRatio() {},
		setSize() {},
		render() {},
		dispose() {},
	};

}

function SetControls( { controls } ) {

	const [ set, get ] = useThree( state => [ state.set, state.get ] );
	getState = get;
	useEffect( () => set( { controls } ), [ controls, set ] );
	return null;

}

describe( 'CameraTransition', () => {

	let root, controls, transition, frame;

	async function render( mode ) {

		await act( async () => {

			root.render(
				<>
					<SetControls controls={ controls } />
					<CameraTransition ref={ t => transition = t } mode={ mode } duration={ 100 } />
				</>,
			);

		} );

	}

	async function advance( deltaTime = 0 ) {

		// step the manager clock by a fixed amount before the frame callback calls "update"
		transition._clock.getDelta = () => deltaTime;
		frame += 1000;
		await act( async () => getState().advance( frame ) );

	}

	beforeEach( async () => {

		controls = { enabled: true };
		frame = 0;
		root = createRoot( createCanvas() );
		await act( async () => {

			await root.configure( {
				gl: createRenderer(),
				frameloop: 'never',
				size: { width: 100, height: 100, top: 0, left: 0 },
				events: undefined,
			} );

		} );

	} );

	afterEach( async () => {

		await act( async () => root.unmount() );

	} );

	it( 'does not re-enable controls the user disabled while no transition runs.', async () => {

		await render( 'perspective' );
		controls.enabled = false;
		await advance();
		await advance();

		expect( controls.enabled ).toBe( false );

	} );

	it( 'disables the controls during a transition and restores them once it ends.', async () => {

		await render( 'perspective' );
		await render( 'orthographic' );
		await advance( 0.05 );

		expect( transition.animating ).toBe( true );
		expect( controls.enabled ).toBe( false );

		await advance( 0.06 );

		expect( transition.animating ).toBe( false );
		expect( controls.enabled ).toBe( true );

	} );

	it( 'keeps the controls disabled after a transition if they were disabled when it began.', async () => {

		await render( 'perspective' );
		controls.enabled = false;
		await render( 'orthographic' );
		await advance( 0.05 );
		await advance( 0.06 );

		expect( transition.animating ).toBe( false );
		expect( controls.enabled ).toBe( false );

	} );

} );
