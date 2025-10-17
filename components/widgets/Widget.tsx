export interface WidgetProps{ type:string }
export default function Widget({type}:WidgetProps){ return (<div className='bg-gray-700 rounded-lg p-4'><h2 className='text-xl font-bold text-white'>Widget</h2><p className='text-sm text-gray-300'>Type: {type}</p></div>) }
